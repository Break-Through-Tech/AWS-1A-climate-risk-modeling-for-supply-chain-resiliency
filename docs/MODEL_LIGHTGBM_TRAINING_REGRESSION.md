# Model Training Decisions & Experiments

**Original training notebook hyperparameters**

| Setting | Value |
| --- | --- |
| `learning_rate` | 0.04 |
| `num_leaves` / `max_depth` | 8 / 7 |
| `min_child_samples` | 25 |
| `lambda_l1` / `lambda_l2` | 0.2 / 1.5 |
| `num_boost_round` | 250 |
| early stopping | 30 |

---

## 1. Switch from risk classification to SSTA regression

**Decision / Hypothesis**  
Multiclass `target_risk` training was collapsing toward Neutral and missing extremes. Predicting continuous `target_ssta` (then binning to NOAA tiers) should preserve magnitude information and improve ranking of warm/cool events.

**Experiment**  

- Target: `target_ssta` (3-month-ahead anomaly)  
- Model: LightGBM **regressor** (RMSE)  
- Risk metrics: bin preds with the same NOAA thresholds used for `target_risk`

**Results (absolute / main model)**  

| Split | RMSE  | MAE   | Macro F1 |
| ----- | ----- | ----- | -------- |
| Train | 0.421 | 0.301 | —        |
| Val   | 0.759 | 0.563 | 0.209    |
| Test  | 1.165 | 0.826 | 0.299    |

**Interpretation**  
The model can predict a temperature anomaly, but it still struggles to turn that prediction into the right risk tier. Validation Macro F1 is 0.209, below Persistence at 0.353. Test has a different mix of risk classes, so its higher score does not show that the model has solved extreme-event detection.

---

## 2. LightGBM vs Dummy & Persistence baselines

**Decision / Hypothesis**  
Any useful model must beat:

1. **Dummy** — always `Neutral`
2. **Persistence** — `target_risk = current_risk`

Persistence is the real bar (ENSO is strongly autocorrelated).

**Experiment**  
Score Dummy, Persistence, and binned absolute LightGBM on val and test.

**Results**

| Model | Val Acc | Val Macro F1 | Test Acc | Test Macro F1 |
| --- | --- | --- | --- | --- |
| Dummy | 0.495 | 0.132 | 0.450 | 0.124 |
| Persistence | 0.525 | **0.353** | 0.438 | **0.308** |
| LightGBM (absolute, full features) | 0.514 | 0.209 | 0.496 | 0.299 |

**Interpretation**  

- Beats Dummy on both splits.  
- **Does not beat Persistence on val** (0.209 vs 0.353).  
- On test, roughly tied with Persistence (0.299 vs 0.308).  
- Extremes remain the failure mode (Extreme Cool/Warm F1 = 0 on val for absolute LightGBM).

---

## 3. Hyperparameter changes for overfitting

**Hypothesis**  
The model makes smaller errors on training data than on validation data. Stronger regularization and slower learning were tried to see whether they help on later years.

**Experiment history**  
An earlier, more aggressive regularized config was tried (`learning_rate=0.02`, `min_child_samples=40`, higher L1/L2, 300 rounds). Val Macro F1 stayed around 0.22. The original training notebook uses the milder settings documented at the top of this file (`learning_rate=0.04`, `min_child_samples=25`, etc.). The fine-tuning notebook starts from those settings before running the Optuna search.

**Results (absolute model, current params)**  

| Config | Train RMSE | Val RMSE | Val Macro F1 | Test Macro F1 |
| --- | --- | --- | --- | --- |
| Current notebook params | 0.421 | 0.759 | 0.209 | 0.299 |

**Interpretation**  
Changing the regularization did not make this model beat Persistence. The next experiments should focus on what the model predicts and which inputs it uses.

**Conclusion**  
Keep the current notebook params as the shared default for absolute and delta runs, but do not expect big F1 gains from tuning alone.

---

## 4. Feature-set experiments

**Decision / Hypothesis**  
Humidity, month sin/cos, and historical local wind lags/rolls add noise more than signal for 3-month-ahead SSTA. Dropping them may match or beat the full feature model.

**Experiment**  
The original training notebook compares feature subsets for absolute SSTA prediction using a 100-round limit. The main absolute model uses a 250-round limit. Compare the subsets with each other under their shared budget. The later fine-tuning notebook uses a delta target and 36 rounds for its controlled experiments.

| Set | # | Change |
| --- | --- | --- |
| FULL | 36 | All model features |
| TRIMMED | 23 | Drop humidity, `month_sin`/`month_cos`, local wind lags/rolls |
| PHYSICAL | 16 | Lean SSTA / basin / air-temp / current wind (no lat/lon) |

**Results (validation; absolute target)**  

| Model / Strategy | Features | Val Macro F1 | Acc | Val RMSE | Beats Persist F1? |
| --- | --- | --- | --- | --- | --- |
| Dummy | 0 | 0.132 | 0.495 | — | No |
| Persistence | 0 | **0.353** | 0.525 | 0.782 | — |
| LightGBM Full | 36 | 0.209 | 0.515 | 0.759 | No |
| LightGBM Trimmed | 23 | 0.226 | 0.520 | 0.739 | No |
| LightGBM Physical | 16 | **0.233** | 0.517 | **0.738** | No |

**Interpretation**  
The trimmed and physical sets do a little better than the full set on validation. The physical set scores 0.233 Macro F1, but Persistence still leads at 0.353. All three feature sets miss every Extreme Warm case in validation. Since several inputs were removed together, this does not tell us the effect of humidity alone.

**Conclusion**  
Prefer **TRIMMED (23)** or **PHYSICAL (16)** over FULL for absolute runs (simpler, similar or slightly better). Re-check both under the **delta** target next. FULL is optional for completeness checks only.

---

## 5. Which metrics to trust

Need both continuous skill and risk-tier skill.

**Experiment**  
Track in parallel:

- **RMSE / MAE** on reconstructed / absolute `target_ssta`  
- **Macro F1 / Accuracy** vs Dummy & Persistence (decision-relevant)

**Results**  
Lower Val RMSE did not reliably mean higher Macro F1 vs Persistence. Absolute Test Macro F1 (~0.30) can look fine while Val Macro F1 (~0.21) still fails the Persistence bar.

**Interpretation**  
Smaller temperature errors do not always mean better risk labels. Check both RMSE and Macro F1, and use validation performance against Persistence to compare models.

**Conclusion**  
**Primary selection rule:** improve Val Macro F1 vs Persistence, with Val RMSE as a secondary check. Use Test only as a final holdout readout.

---

## 6. Residual (delta) regression vs absolute SSTA

**Decision / Hypothesis**  
Absolute `target_ssta` regression compresses toward Neutral (L2 / regression-to-the-mean). Predicting the change from current conditions:

`delta = target_ssta − ssta`  
`pred_ssta = ssta + pred_delta`

starts the forecast at Persistence and only moves when features support a real 3-month shift.

**Experiment**  
Same LightGBM hyperparameters and full feature matrix as the main absolute model. Only the training label changes. Reconstructed absolute predictions are binned with the same NOAA thresholds.

**Results**

| Model | Val RMSE | Val Macro F1 | Test RMSE | Test Macro F1 |
| --- | --- | --- | --- | --- |
| Persistence (`ssta` / `current_risk`) | 0.782 | **0.353** | 1.212 | 0.308 |
| LightGBM absolute | 0.759 | 0.209 | 1.165 | 0.299 |
| LightGBM **delta** | **0.721** | **0.296** | **0.967** | **0.374** |

| Check | Absolute | Delta |
| --- | --- | --- |
| Val predicted SSTA range | −1.17 … +1.48 | −2.22 … +2.23 |
| Val Extreme Cool F1 | 0.000 | 0.128 |
| Val Extreme Warm F1 | 0.000 | 0.000 |
| Beats Persistence Val Macro F1? | No | No (closer: 0.296 vs 0.353) |
| Beats Persistence Test Macro F1? | No | **Yes** (0.374 vs 0.308) |

**Interpretation**

Predicting the change from today's anomaly does better than direct prediction on both validation and test. Validation Macro F1 rises from 0.209 to 0.296, but Persistence still leads at 0.353. On test, the delta model beats Persistence (0.374 vs 0.308). It catches some Extreme Cool cases in validation, but still misses every Extreme Warm case. The delta approach is worth developing further, but it has not yet met the validation bar.

**Conclusion**  
**Prefer the residual / delta target** over absolute `target_ssta` for LightGBM going forward. Keep absolute training only as a reference baseline.

### Controlled validation experiments

Section 5 of the fine-tuning notebook compares four independent changes against the saved Optuna winner (trial 26, 36 rounds). The experiments share the same fitting parameters, validation rows, and risk cutoffs. Part 6 ranks all eight forecasts at the fixed cutoffs, then compares the original and physical-interaction models using classification reports and confusion matrices. [Model comparison](../notebooks/model_lightgbm_fine_tuning.ipynb#6-model-comparison)

The physical-interactions experiment ranked first on validation at 0.3548 Macro F1, ahead of Persistence (0.3533) and the tuned control (0.3503). The original LightGBM had the lowest RMSE in the comparison (0.7208°C). Humidity removal, the 16-feature physical subset, and sample weighting lowered Macro F1 relative to the control. Extreme Warm recall stayed at zero of 17 for the control and all four experiments. The interaction result is a small improvement on the validation period and applies to the three added features together.

---

## 7. LightGBM fine-tuning, cutoff calibration, and final holdout

### What fine-tuning achieved

At the original cutoffs, Optuna improved validation Macro F1 by 0.0541 and physical interactions added 0.0044 using unrounded scores. The interaction fit beat Persistence by 0.0015 and raised accuracy from 54.48% to 56.25% compared with the original. Both changes increased RMSE slightly compared with the preceding fit. Humidity removal, the 16-feature physical subset, and sample weighting changed Macro F1 by −0.0014, −0.0087, and −0.0175 relative to the Optuna control, respectively. The control and all four variants missed every validation Extreme Warm case at fixed cutoffs.

| Validation forecast (fixed cutoffs) | Macro F1 | RMSE (°C) |
| --- | ---: | ---: |
| Dummy | 0.1325 | 0.8590 |
| Persistence | 0.3533 | 0.7817 |
| Original LightGBM delta | 0.2962 | 0.7208 |
| Optuna-tuned LightGBM | 0.3503 | 0.7256 |
| Physical interactions | 0.3548 | 0.7277 |

### Why calibrate the cutoffs separately

The regressor minimizes squared temperature error, while risk assessment gives each tier equal weight in Macro F1. To measure the effect of the binning rule, we froze the winning regressor and used the exact same validation SSTA predictions and stored target labels for all 81 cutoff combinations. Each extreme cutoff could move by ±0.25°C and each moderate cutoff by ±0.15°C. The grid included the fixed cutoffs, and ties favored the smallest total change before ordering by cutoff tuple.

Calibration raised validation Macro F1 from 0.3548 to 0.3726 (+0.0179). Accuracy declined from 56.25% to 54.48%, and RMSE stayed at 0.7277°C. Extreme Cool recall improved from 19 to 30 of 110, with lower precision. Extreme Warm recall rose from zero to 1 of 17, with precision of 1 in 16 predictions.

### What generalized to the holdout

| Test forecast | Macro F1 | Accuracy | RMSE (°C) |
| --- | ---: | ---: | ---: |
| Dummy | 0.1241 | 0.4496 | 1.5931 |
| Persistence | 0.3077 | 0.4380 | 1.2120 |
| Original LightGBM delta | **0.3738** | **0.5605** | **0.9667** |
| Fine-tuned LightGBM (fixed) | 0.3313 | 0.4899 | 1.0891 |
| Fine-tuned LightGBM (calibrated) | 0.3279 | 0.4726 | 1.0891 |

The fine-tuned model beat Persistence with either set of cutoffs. Its validation gains over the original LightGBM did not generalize. The original model led on all three holdout metrics. Calibration lowered the fine-tuned model's holdout Macro F1 by 0.0034, even though it increased Extreme Warm detections from 100 to 111 of 169. Both models missed all seven Extreme Cool cases.

The holdout represents 15 forecast months, with 169 Extreme Warm observations compared with 17 in validation. Part 7 selects cutoffs using the physical-interaction validation forecasts. Part 8 applies both cutoff sets to the same fine-tuned holdout forecasts and uses fixed cutoffs for Dummy, Persistence, and the original LightGBM. [Holdout results](../notebooks/model_lightgbm_fine_tuning.ipynb#8-final-evaluation-and-export)

### Frozen configuration and reproducibility

| Setting | Value |
| --- | --- |
| Training target | `target_ssta - ssta`, squared-error LightGBM regression, reconstruct `ssta + predicted_delta` |
| Features | Original 36 plus `ssta * west_pac_zwind_anom`, `ssta_change3 * west_pac_zwind_anom`, and `ssta_change1 - (ssta_lag1 - ssta_lag2)`. The exported metadata lists all 39 in order. |
| Optuna settings | Trial 26, `learning_rate=0.020737043156998803`, `max_depth=6`, `num_leaves=26`, `min_child_samples=48`, `lambda_l1=1.0020357844977343`, `lambda_l2=5.687559186846208` |
| Fitting | 36 rounds, train only, no sample weighting or early stopping. Original comparator uses round 69 selected during validation. |
| Fixed cutoffs (°C) | −1.50, −0.50, 0.50, 1.50 |
| Calibrated cutoffs (°C) | −1.25, −0.35, 0.50, 1.25 |
| Seeds | Optuna TPE 42. LightGBM defaults `seed=0`, `data_random_seed=1`, `feature_fraction_seed=2`, `bagging_seed=3`, `drop_seed=4`, `objective_seed=5`, `extra_seed=6`. |
| Versions | Python 3.13.9, LightGBM 4.7.0, Optuna 5.1.0, NumPy 2.3.5, pandas 2.3.3, scikit-learn 1.7.2, Matplotlib 3.10.6 |

The notebook exports the validation winner to `models/lightgbm_fine_tuned.txt` and saves the ordered features and both cutoff sets in `models/lightgbm_fine_tuned.json`. Its default run skips the test CSV. Set `run_final_test = True` to reproduce the saved holdout table.

---

## One-line summary

In the original experiment, residual LightGBM (`pred = ssta + Δ`) improved on absolute regression on both splits. It beat Persistence on test Macro F1, and Persistence led on validation.

---

## Known limitations

1. Absolute predictions compress toward Neutral under L2. Val targets range about −3.45…+2.81°C; absolute preds were about −1.17…+1.48°C (delta widens to about −2.22…+2.23°C). Squared error rewards cautious central estimates; fixed tier cutoffs then miss events.  
2. Train / val / test cover different climate regimes. Extreme Warm counts: train **66**, val **17**, test **169**. Test `target_ssta` reaches **+5.60°C**, beyond the training max (**+3.93°C**). The test set has only **15** forecast months (694 site-rows), so it is especially sensitive to 1997–98.
