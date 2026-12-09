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
**Primary selection rule:** improve Val Macro F1 vs Persistence, with Val RMSE as a secondary check. Reserve the testing data for final evaluation.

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
## 7. LightGBM Fine-Tuning, Cutoff Calibration, and Final Testing

### How we used validation data

We used the same validation period (1994–1996) for three decisions:

- Optuna selected hyperparameters based on validation Macro F1.
- Feature experiments were compared using validation results.
- Cutoff calibration selected thresholds using validation labels.

Using the same data repeatedly can make our choices fit that particular period too closely. This means validation scores may be optimistic and might not represent performance on new data.

For example, calibration improved validation Macro F1 from 0.3548 to 0.3726, but it decreased testing Macro F1 from 0.3313 to 0.3279.

We therefore treat the validation results as exploratory rather than a final measure of model performance.

### Data leakage checks

**1. Backward filling might introduce future information**

The cleaning notebook and TAO cleaning script use `ffill(limit=3).bfill(limit=1)` to fill missing wind and air temperature values before splitting the data.

Forward filling uses the previous available observation, while backward filling uses a later observation to fill a missing value. This means some historical values might be filled using information from the future. If that information would not have been available at prediction time, it could introduce data leakage.

We also noticed that the TAO filling process might carry values across different buoy boundaries. Similar concerns exist in the El Niño cleaning process.

We haven't fully investigated or corrected these steps yet, so this is something we should look into.

[Cleaning notebook](../notebooks/data_cleaning_preprocessing_pipeline.ipynb) 

**2. Monthly averages might include future information**

The TAO cleaning process calculates monthly averages using `groupby('month').transform('mean')` across the full dataset, before splitting it into training, validation, and testing.

This means the average for a particular month might include observations from future years. For example, when filling an earlier missing value, the calculation might also use data from 1997–98.

We tested this by running the cleaning process with and without the 1997–98 data. Some earlier wind, air temperature, and humidity values changed.

The El Niño sample also uses overall column averages to fill remaining missing values, which raises a similar concern.

We haven't confirmed the full impact of these steps, but they could allow future information to influence earlier data. We should investigate whether these averages need to be calculated using training data only.

[Cleaning notebook](../notebooks/data_cleaning_preprocessing_pipeline.ipynb) 


### What fine-tuning achieved

At the original cutoffs, Optuna improved validation Macro F1 by 0.0541 compared with the original model. Adding physical interaction features improved it by another 0.0044.

The physical-interaction model slightly outperformed Persistence by 0.0015 Macro F1. Its accuracy also increased from 54.48% to 56.25% compared with the original model.

However, both changes slightly increased RMSE, meaning the temperature predictions became a little less accurate numerically.

The other experiments did not improve Macro F1 over the Optuna control:

- Removing humidity: −0.0014
- Using only 16 physical features: −0.0087
- Adding sample weights: −0.0175

At the original cutoffs, none of the four fine-tuned versions correctly identified any Extreme Warm cases in validation.

| Validation forecast (fixed cutoffs) | Macro F1 | RMSE (°C) |
| --- | ---: | ---: |
| Dummy | 0.1325 | 0.8590 |
| Persistence | 0.3533 | 0.7817 |
| Original LightGBM delta | 0.2962 | 0.7208 |
| Optuna-tuned LightGBM | 0.3503 | 0.7256 |
| Physical interactions | 0.3548 | 0.7277 |

### Why we adjusted the cutoffs separately

LightGBM is trained to minimize temperature prediction errors. However, our project also needs to classify predictions into five risk categories, where Macro F1 gives each category equal importance.

A prediction can be close to the actual temperature but still fall into the wrong risk category. We wanted to see whether adjusting the classification cutoffs could improve this.

We kept the trained LightGBM model and its predictions unchanged. We then tested 81 different cutoff combinations using the same validation predictions and labels.

We allowed:
- Extreme cutoffs to change by up to ±0.25°C.
- Moderate cutoffs to change by up to ±0.15°C.

The original fixed cutoffs were included in the search. If multiple combinations had the same score, we preferred the one closest to the original cutoffs.

Calibration improved validation Macro F1 from 0.3548 to 0.3726. However, accuracy decreased from 56.25% to 54.48%, while RMSE stayed the same at 0.7277°C.

We also saw some improvement in detecting extreme events:

- **Extreme Cool:** Correct predictions increased from 19 to 30 out of 110 actual cases, although precision decreased.
- **Extreme Warm:** The model went from missing all 17 cases to identifying 1. However, only 1 of its 16 Extreme Warm predictions was correct.

Overall, calibration improved the balance between risk categories, but it did not solve the model's difficulty with extreme events.

### Results on the 1997–98 testing data

In the fine-tuning notebook, Part 8 reads `features-test.csv` only when `run_final_test = True`. The model, features, and cutoffs are already selected by this point.

However, there are two important limitations:

- The original training notebook had already reported results for this period, so 1997–98 was not completely unseen across the entire project.
- Some 1997–98 sensor readings still influence earlier input values through the preprocessing steps described above.

Therefore, the testing results should be interpreted with these limitations in mind.

[Final evaluation](../notebooks/model_lightgbm_fine_tuning.ipynb#8-final-evaluation-and-export)

| Test forecast | Macro F1 | Accuracy | RMSE (°C) |
| --- | ---: | ---: | ---: |
| Dummy | 0.1241 | 0.4496 | 1.5931 |
| Persistence | 0.3077 | 0.4380 | 1.2120 |
| Original LightGBM delta | **0.3738** | **0.5605** | **0.9667** |
| Fine-tuned LightGBM (fixed) | 0.3313 | 0.4899 | 1.0891 |
| Fine-tuned LightGBM (calibrated) | 0.3279 | 0.4726 | 1.0891 |

The results were different from what we saw during validation.

The fine-tuned model still outperformed Persistence with both cutoff sets. However, its improvements over the original LightGBM did not carry over to the testing data.

The original LightGBM achieved the best results across all three metrics.

Calibration slightly reduced Macro F1 on the testing data, from 0.3313 to 0.3279. It increased the number of Extreme Warm detections from 100 to 111 out of 169 actual cases. Both fine-tuned versions missed all seven Extreme Cool cases.

The testing data contains only 15 forecast months (694 site-rows). It also has a very different number of extreme events compared with validation, with 169 Extreme Warm observations versus only 17 in validation.

For this experiment, we selected the calibrated cutoffs using the physical-interaction model's validation predictions. We then applied both fixed and calibrated cutoffs to the same fine-tuned predictions on the testing data. Dummy, Persistence, and the original LightGBM were evaluated using fixed cutoffs.

### Final model configuration

The following settings were used for the fine-tuned model.

| Setting | Value |
| --- | --- |
| Training target | `target_ssta - ssta` |
| Model objective | Squared-error LightGBM regression |
| Final prediction | `ssta + predicted_delta` |
| Features | Original 36 plus 3 physical interaction features (39 total) |
| Optuna trial | 26 |
| Learning rate | 0.020737 |
| Max depth | 6 |
| Number of leaves | 26 |
| Minimum child samples | 48 |
| L1 regularization | 1.0020 |
| L2 regularization | 5.6876 |
| Training rounds | 36 |
| Sample weighting | None |
| Early stopping | None |

The original model used 69 training rounds, selected during validation.

The two cutoff sets were:

| Cutoff | Fixed | Calibrated |
| --- | ---: | ---: |
| Extreme Cool | -1.50 | -1.25 |
| Cool | -0.50 | -0.35 |
| Warm | +0.50 | +0.50 |
| Extreme Warm | +1.50 | +1.25 |

The Optuna search used seed 42. LightGBM used its default seeds:

`seed=0`, `data_random_seed=1`, `feature_fraction_seed=2`, `bagging_seed=3`, `drop_seed=4`, `objective_seed=5`, `extra_seed=6`.

**Software versions:** Python 3.13.9, LightGBM 4.7.0, Optuna 5.1.0, NumPy 2.3.5, pandas 2.3.3, scikit-learn 1.7.2, Matplotlib 3.10.6.

The notebook exports the fine-tuned model to `models/lightgbm_fine_tuned.txt`. It also saves the feature order and both cutoff sets in `models/lightgbm_fine_tuned.json`.

By default, the notebook skips the testing data. Set `run_final_test = True` to reproduce the saved results.

Keep `models/.gitkeep` so fresh checkouts include the empty `models/` directory. The notebook also creates the directory when needed, and `.gitignore` keeps generated model files out of Git.

---

## Known limitations

1. **Predictions tend to stay close to Neutral.** The original absolute-value model produced predictions in a much smaller range than the actual values. For validation, actual targets ranged from approximately -3.45°C to +2.81°C, while predictions ranged from -1.17°C to +1.48°C. Predicting the change in SSTA helped widen this range, but extreme events remain difficult to predict.

2. **Preprocessing still has potential temporal leakage.** Backward filling and full-history monthly averages can allow later observations to influence earlier values. SST climatology was corrected, but wind and air temperature preprocessing still needs attention.

3. **The datasets cover different climate conditions.** Extreme Warm counts were 66 in training, 17 in validation, and 169 in testing. The testing data also contains temperatures up to +5.60°C, compared with a training maximum of +3.93°C.

4. **The testing period is short.** It contains only 15 forecast months and 694 site-rows, so the results may be heavily influenced by the climate conditions during 1997–98.

## Future plan

1. Separate Hyperparameter Tuning, Feature Selection, and Calibration

Our current approach uses the same validation period for Optuna,
feature comparisons, and cutoff calibration. This can cause our
modeling decisions to become too dependent on those particular years.

We plan to separate these steps:

- **1980–1993:** Use rolling-origin validation within the training
  period to select Optuna hyperparameters.
- **1994–1995:** Compare feature combinations and select the
  features to keep.
- **1996:** Select classification cutoffs using a separate
  calibration period.
- **1997–1998:** Keep the holdout for final evaluation only.

This gives each stage a separate dataset and reduces the risk of overfitting our decisions to the same validation labels.

2. **Investigate Data Leakage**

We need to fully investigate and correct the data leakage issues identified in the preprocessing steps. 

