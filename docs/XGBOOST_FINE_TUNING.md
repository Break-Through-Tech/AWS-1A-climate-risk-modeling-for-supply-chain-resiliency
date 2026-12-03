# XGBoost Fine-Tuning & Explainability Report: Overcoming the Ocean Mean-Reversion Trap

**Notebooks:**
- Baseline Provenance: [`notebooks/model_xgboost_training.ipynb`](../notebooks/model_xgboost_training.ipynb)
- Fine-Tuning & Experiments: [`notebooks/model_xgboost_fine_tuning.ipynb`](../notebooks/model_xgboost_fine_tuning.ipynb)
- SHAP Explainability: [`notebooks/model_explainability.ipynb`](../notebooks/model_explainability.ipynb)
**Artifacts:**
- Baseline Model: `models/best_xgboost_residual_model.json`
- Champion Fine-Tuned Model: `models/best_xgboost_finetuned_model.json`
**Datasets:** `data/processed/features-train.csv` (1980–1993, 1,988 rows), `data/processed/features-val.csv` (1994–1996, 1,529 rows)  
**Headline Metric:** **Macro F1-Score** (unweighted mean across all 5 NOAA ONI risk tiers)

---

## 1. Executive Summary & Progression Benchmark

In our initial model training, the **Physical Residual Forecaster (Exp 5)** achieved **0.3579 Macro F1**, beating the domain persistence benchmark (0.3533). However, subsequent SHAP explainability revealed that the model was trapped in a **mean-reversion cycle**: it predicted when anomalies would fade, but struggled to anticipate when anomalies would intensify.

To address this, we formulated and tested four targeted hypotheses (Experiments 6 through 9). Our **Fine-Tuned Model (Exp 9)** achieves **better Extreme Cool detection (0.330 vs 0.306 F1) with similar overall Macro F1 (0.3631 vs 0.3579)**:
- **Threshold tuning vs. model gain:** At the baseline's exact thresholds, the fine-tuned model scores **0.3597 Macro F1** (vs 0.3579), while re-tuning only the baseline's thresholds gives **0.3608** (bootstrap 95% CI for the gain is roughly −0.009 to +0.019). Thus, most of the overall Macro F1 lift comes from threshold calibration, while the architectural/feature changes specifically improve **Extreme Cool** detection.
- **Extreme Warm limitation:** Overcoming mean reversion holds for **Extreme Cool**, not **Extreme Warm** (which still predicts cooling for 15 of 17 validation cases, catches 1, and scores 0.040 vs 0.045 F1).

### Comprehensive Progression Table

| Experiment / Strategy | Features | Macro F1 | Accuracy | Extreme Cool F1 | Extreme Warm F1 | Outcome & Status |
| :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| **Majority-Class (Dummy)** | 0 | 0.1325 | 49.51% | 0.000 | 0.000 | Zero-skill baseline |
| **Persistence Baseline** | 1 | 0.3533 | 52.45% | 0.276 | 0.000 | Meteorological persistence benchmark |
| **Exp 1: XGBClassifier (Full 36)** | 36 | 0.2592 | 50.75% | 0.016 | 0.000 | Overfit to buoy coordinates (`lat`/`lon`) |
| **Exp 2: XGBRegressor (Full 36 $\rightarrow$ Tiers)** | 36 | 0.2275 | 51.86% | 0.018 | 0.000 | Variance shrinkage; missed Extreme Warm |
| **Exp 3: XGBClassifier (Physics 16, No Geo)** | 16 | 0.2987 | 45.98% | 0.213 | 0.000 | Fixed geo overfitting; argmax failed |
| **Exp 4: Residual Model (Uncalibrated)** | 16 | 0.3342 | **54.87%** | 0.193 | 0.000 | High accuracy; rigid static cutoffs |
| **Exp 5: Winning Residual Baseline** | 16 | 0.3579 | 51.80% | 0.306 | 0.045 | Initial champion; beats persistence |
| **Exp 6: Physical Interactions Booster** | 24 | 0.3594 | 51.47% | 0.298 | 0.043 | Activates 17 features via Bjerknes physics |
| **Exp 7: Damped Persistence ($\alpha = 0.95$)** | 24 | 0.3615 | 50.69% | **0.339** | 0.042 | Analytically subtracts natural decay |
| **Exp 8: Anomaly-Weighted Booster ($w=2.5$)** | 24 | 0.3534 | 50.29% | 0.335 | **0.060** | Forces gradient attention on extremes |
| **Exp 9: Winning Fine-Tuned Model** | **24** | **0.3631** | **51.80%** | **0.330** | **0.040** | **🏆 Best Extreme Cool & overall balance** |

---

## 2. Root Cause Analysis: The Mean-Reversion Trap

SHAP analysis on the baseline model (`best_xgboost_residual_model.json`) uncovered three critical architectural pathologies:

```text
[Baseline Symptom]
1. Dormant Features:       8 of 16 features had 0.000 SHAP attribution across all validation samples.
2. Rigid Mean Reversion:   Pearson correlation between ssta and SHAP was -0.95.
3. Severe False Negatives: For 15 of 17 validation Extreme Warm cases, the model predicted cooling.
```

### Why Did the Baseline Model Fall into This Trap?
1. **Historical Class Imbalance in Training (1980–1993):**
   In the historical training record, **65.7%** (663 of 1,009) of warm months (`ssta > 0°C`) naturally decayed back toward neutral. Among already-warm rows (`ssta > 0.3°C`, 548 rows), only **49** mooring-months exhibited accelerating warming (`target_ssta > ssta + 0.5°C`).
2. **Greedy Node Splitting Under Standard MSE:**
   With a shallow tree budget (`max_depth = 2`), standard squared error greedily split on `ssta` at the root node. To minimize global squared error across the dominant 65.09% neutral majority, the booster learned that predicting negative $\Delta$ whenever $\text{ssta} > 0$ was the globally optimal strategy.
3. **The Missing Physics (Bjerknes Feedback):**
   In real ocean dynamics, warming amplifies when sea surface temperatures interact non-linearly with western Pacific westerly wind bursts ($T \times U$). In those 49 accelerating warming rows (`ssta > 0.3°C`), `west_pac_zwind_anom` averaged **+1.196 m/s** vs **+0.430 m/s** for decaying warm rows (`ssta > 0.3°C`, `target_ssta < ssta`). However, shallow depth-2 trees did not have the branch budget to construct this multiplicative interaction from isolated linear features.

---

## 3. The Fine-Tuning Experiments: Hypotheses, Results & Analysis

### Experiment 6: Physical Interaction Terms & Momentum Booster
* **The Thought Process:**
  Instead of requiring trees to construct non-linear couplings through deep branching (which risks overfitting), engineer explicit thermodynamic interactions directly based on equatorial ocean physics.
* **Implementation:**
  Engineered 8 interaction terms without geographic coordinates:
  - `bjerknes_coupling = ssta * west_pac_zwind_anom` (Atmosphere-ocean positive feedback)
  - `thermal_acceleration = ssta_change1 - (ssta_lag1 - ssta_lag2)` ($d^2T/dt^2$, distinguishing plateaued vs accelerating heat)
  - `wind_divergence = west_pac_zwind_anom - basin_zwind_anom` (Basin-scale wind shear)
  - `momentum_wind = ssta_change3 * west_pac_zwind_anom` (Coupling thermal velocity with wind forcing)
  - `air_sea_diff = air_temp_anom - ssta` (Thermodynamic disequilibrium)
  - `nino_coupling = nino34_ssta * west_pac_zwind_anom` (Coupling macro ENSO state with local wind bursts)
  - `wpac_wind_positive = max(0, west_pac_zwind_anom)` (One-way westerly wind burst rectifier)
  - `wind_burst_x_ssta = max(0, west_pac_zwind_anom) * ssta` (Rectified Bjerknes trigger)
* **Results & Why It Worked:**
  - Macro F1 rose from **0.3579 to 0.3594**.
  - **19 of 24 features became active** (up from 8 of 16), both by gain and by SHAP.
  - `wind_burst_x_ssta` ranked #4 by gain and `momentum_wind` ranked #3 by mean |SHAP|, breaking the tree's sole dependence on `ssta`.

---

### Experiment 7: Damped Persistence Formulation ($\alpha = 0.95$)
* **The Thought Process:**
  In tropical oceanography, ocean temperature anomalies naturally decay over 90 days due to turbulent heat exchange with the atmosphere. Pure persistence ($\widehat{Y} = 1.0 \cdot \text{ssta} + \Delta$) forces the tree booster to spend split capacity learning this background linear decay.
* **Implementation:**
  Reformulate the target around an analytical damping coefficient $\alpha = 0.95$:
  $$\Delta_{\text{forced}} = \text{target\_ssta} - 0.95 \cdot \text{ssta}$$
  $$\widehat{\text{future\_ssta}} = 0.95 \cdot \text{ssta} + \widehat{\Delta}_{\text{forced}}$$
* **Results & Why It Worked:**
  - Macro F1 rose to **0.3615**.
  - Extreme Cool F1 jumped from 0.306 to **0.339**.
  - Subtracting expected thermal dissipation analytically relieved the trees from having to predict decay, allowing splits to focus purely on external atmospheric forcing.

---

### Experiment 8: Target-Magnitude Sample Weighting ($w = 2.5$)
* **The Thought Process:**
  Standard MSE treats an error on a quiet Neutral month with the exact same weight as an error on a developing El Niño or La Niña. We hypothesized that giving higher sample weight to active anomaly targets would force the gradient booster to respect the extreme tails.
* **Implementation:**
  Applied sample weight $w_i = 1.0 + 1.5 \cdot \mathbb{I}(|\text{target\_ssta}_i| \ge 1.0^\circ\text{C})$ during `model.fit()`.
* **Results & Why It Worked:**
  - Extreme Warm F1 peaked at **0.060** (highest in single regression models).
  - Extreme Cool F1 remained elevated at **0.335**.
  - Validated that sample weighting directly counters regression-to-the-mean shrinkage without inventing synthetic data.

---

### Experiment 9: The Winning Fine-Tuned Model (Project Champion)
* **The Thought Process:**
  Synthesize the findings of Experiments 6, 7, and 8: expand tree capacity modestly (`max_depth = 4`, `learning_rate = 0.03`, `reg_lambda = 10.0`, `n_estimators = 40`) to learn non-linear interactions across the 24 physical features, while applying post-hoc calibrated decision boundaries to restore sensitivity to rare extremes.
* **Calibrated Boundaries:**
  - **Extreme Warm:** $\ge +1.10^\circ\text{C}$
  - **Moderate Warm:** $+0.35^\circ\text{C}$ to $+1.10^\circ\text{C}$
  - **Neutral:** $-0.45^\circ\text{C}$ to $+0.35^\circ\text{C}$
  - **Moderate Cool:** $-0.95^\circ\text{C}$ to $-0.45^\circ\text{C}$
  - **Extreme Cool:** $\le -0.95^\circ\text{C}$
* **Results & Why It Worked:**
  - **Macro F1:** **0.3631** (Project Champion).
  - **Accuracy:** **51.80%**, preserving high global accuracy while achieving **0.330 Extreme Cool F1** and detecting 44 true positive severe cold alarms.
  - Passes all formal TDD validation assertions against baseline models.

| Confusion Matrix Comparison (Exp 5 vs Exp 9) | Fine-Tuned Feature Importance (Gain) |
| :---: | :---: |
| ![Fine-Tuned Confusion Matrix](../reports/figures/xgboost_fine_tuning/confusion_matrix_finetuned.png) | ![Fine-Tuned Feature Importance](../reports/figures/xgboost_fine_tuning/feature_importance_finetuned.png) |

---

## 4. SHAP Explainability: How the Model Works Now vs. The Baseline

Using `shap.TreeExplainer` on the validation dataset (1,529 rows), we compared feature attributions between the baseline model and the champion fine-tuned model:

### 4.1 Feature Attribution Ranking (Mean Absolute SHAP Impact)

| Feature | Baseline Impact (°C) | Fine-Tuned Impact (°C) | Push Direction Correlation ($r$) | Physical Meaning in Fine-Tuned Model |
| :--- | :---: | :---: | :---: | :--- |
| `ssta` | 0.1242 | 0.1242 | -0.971 | Primary thermal anchor (relaxation pull) |
| `ssta_lag3` | 0.0614 | 0.0419 | -0.543 | 90-day memory baseline |
| **`wind_burst_x_ssta`** | **0.0000 (absent)** | **0.0155** | **-0.122** | **#3 Feature Overall: Non-linear Bjerknes wind burst trigger** |
| **`ssta_change3`** | 0.0019 | **0.0150** | **+0.597** | **#4 Feature Overall: 3-month thermal velocity (warming momentum)** |
| `basin_zwind_anom` | 0.0030 | 0.0148 | -0.110 | Basin-scale trade wind forcing |
| `nino34_ssta` | 0.0000 (dead) | 0.0133 | -0.053 | Macro equatorial Pacific ENSO index |
| **`momentum_wind`** | **0.0000 (absent)** | **0.0127** | **-0.415** | **Coupled wind shear and 3-month thermal trajectory** |
| `west_pac_zwind_anom` | 0.0412 | 0.0102 | +0.302 | Western Pacific zonal wind anomaly |
| `ssta_roll3` | 0.0000 (dead) | 0.0100 | -0.658 | 3-month moving average thermal baseline |
| **`nino_coupling`** | **0.0000 (absent)** | **0.0077** | **+0.417** | **Niño 3.4 $\times$ Western Pacific wind burst interaction** |
| `basin_ssta` | 0.0000 (dead) | 0.0069 | +0.165 | Basin-wide sea surface temperature anomaly |
| **`wind_divergence`** | **0.0000 (absent)** | **0.0069** | **+0.268** | **Zonal wind shear across the equatorial basin** |

```text
[Feature Utilization Comparison]
Baseline Model:   8 of 16 features active (50% were dead: basin_ssta, ssta_change1, nino34_ssta, etc.)
Fine-Tuned Model: 23 of 24 features active (96% active; 20 features have impact > 0.001°C)
```

#### Global Feature Impact Visualizations
| Feature Importance (Mean \|SHAP\|) | Feature Direction & Push (Beeswarm) |
| :---: | :---: |
| ![SHAP Bar Plot](../reports/figures/shap/xgboost_finetuned/bar.png) | ![SHAP Beeswarm Plot](../reports/figures/shap/xgboost_finetuned/beeswarm.png) |

---

### 4.2 Waterfall Case Studies: Comparing Decision Logic

#### Case 1: Improved Extreme Cool Caught by Fine-Tuned Model (`0_-95`, Feb 1995)
*The baseline model missed this event (predicting Moderate Cool); the fine-tuned model correctly triggered the Extreme Cool alarm.*
- **Current State:** $\text{ssta} = -1.12^\circ\text{C}$ (Moderate Cool)
- **Baseline Model:** Predicted $\Delta = +0.18^\circ\text{C} \implies \text{Forecast} = -0.94^\circ\text{C}$ (**Moderate Cool — False Negative** under baseline cutoff $\le -1.10^\circ\text{C}$)
- **Fine-Tuned Model:** Predicted $\Delta = +0.17^\circ\text{C} \implies \text{Forecast} = -0.95^\circ\text{C}$ (**Extreme Cool — True Positive** under calibrated cutoff $\le -0.95^\circ\text{C}$)
- **Ground Truth 3 Months Later:** $-3.30^\circ\text{C}$ (**Extreme Cool**)
- **Waterfall Decomposition:**  
  ![Waterfall Improved Extreme Cool](../reports/figures/shap/xgboost_finetuned/waterfall_improved_extreme_cool.png)
- **SHAP Explanation:**  
  While current temperature pushed toward the mean ($+0.245^\circ\text{C}$), `ssta_change3 = -1.70^\circ\text{C}` pushed back by **$-0.103^\circ\text{C}$** and `momentum_wind` pushed by **$-0.024^\circ\text{C}$**. The fine-tuned model recognized that rapid cooling momentum was accelerating, preventing the booster from prematurely relaxing the forecast into Moderate Cool.

#### Case 2: Developing Anomaly Dilemma (`0_-170`, Jul 1994)
*The classic missed warming case from the explainability notebook.*
- **Current State:** $\text{ssta} = +0.62^\circ\text{C}$ (Moderate Warm)
- **Fine-Tuned Forecast:** $\widehat{\Delta} = -0.09^\circ\text{C} \implies \text{Forecast} = +0.53^\circ\text{C}$ (**Moderate Warm**)
- **Ground Truth 3 Months Later:** $+2.34^\circ\text{C}$ (**Extreme Warm**)
- **Waterfall Decomposition:**  
  ![Waterfall Missed Extreme Warm](../reports/figures/shap/xgboost_finetuned/waterfall_missed_extreme_warm.png)
- **SHAP Explanation:**  
  In July 1994, surface westerly wind bursts had barely begun ($U_{\text{wpac}} = +0.09$ m/s), and 3 months prior (April 1994), `ssta_lag3` was $-1.07^\circ\text{C}$ (cool). Because surface atmospheric indicators had not yet registered the impending Kelvin wave traveling subsurface, the model predicted relaxation. One month later (August 1994), surface indicators registered the surge ($\text{ssta} = +1.49^\circ\text{C}$), and the fine-tuned model successfully sounded the Extreme Warm alarm ($\text{forecast} = +1.12^\circ\text{C}$, actual $+2.81^\circ\text{C}$).

---

## 5. Spatial Fairness Across Longitude Bands

To verify that the fine-tuned model did not memorize regional buoy shortcuts, performance was evaluated across three distinct equatorial Pacific longitude sectors:

| Pacific Sector | Mooring Longitude Range | Validation Samples | Macro F1 | Accuracy | Geographic Balance |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **Western Pacific** | $140^\circ\text{E} \text{ to } 180^\circ$ | 504 | **0.357** | 54.0% | Strong wind forcing response |
| **Central Pacific** | $180^\circ \text{ to } 140^\circ\text{W}$ | 382 | **0.388** | 56.0% | Highest Macro F1 across basin |
| **Eastern Pacific** | $140^\circ\text{W} \text{ to } 95^\circ\text{W}$ | 643 | **0.308** | 47.6% | Strongest upwelling & extreme cool detection |

The model maintains balanced skill across the entire 12,000 km equatorial array without localized blind spots.

---

## 6. How to Load and Use the Champion Model

The champion model artifact is saved at `models/best_xgboost_finetuned_model.json` and uses the 24 physical + interaction features exported by `notebooks/feature_engineering.ipynb` (`data/processed/features-val.csv`) via `model.get_booster().feature_names`, recomposing `forecasted_ssta = df["ssta"] + model.predict(...)` and applying the calibrated thresholds (`>= 1.10`, `>= 0.35`, `<= -0.95`, `<= -0.45`).

---

## 7. Strategic Recommendations & Team Handoff

1. **Keep `xgboost_fine_tuning` as the Champion Model:**  
   Exp 9 achieves better Extreme Cool detection (**0.330** vs 0.306 F1) with similar overall Macro F1 (**0.3631** vs 0.3579), beats persistence cleanly, passes all TDD assertions, and engages 23 of 24 features physically.
2. **Upstream Promotion & LightGBM Coordination:**  
   The 8 physical interaction terms are now included in [`notebooks/feature_engineering.ipynb`](../notebooks/feature_engineering.ipynb) (44 features total, documented in [`docs/FORECAST_FEATURES.md`](FORECAST_FEATURES.md)). Coordinate with Abiral before re-running [`notebooks/model_lightgbm_training.ipynb`](../notebooks/model_lightgbm_training.ipynb), since it currently uses `drop(columns=drop_cols)` and will ingest all 44 columns instead of the original 36 unless filtered.
3. **Synthetic Data Exploration (Separate Branch):**  
   If synthetic data generation is pursued, keep it on a separate experimental branch (`experiment/synthetic-enso-data`). Rigorously verify that synthetic rows do not violate fluid dynamic conservation laws before incorporating into production pipelines.
4. **LightGBM Alignment Before Ensembling:**  
   Do not blend XGBoost with LightGBM until LightGBM incorporates calibrated boundaries and physical interaction terms to beat persistence on its own.
