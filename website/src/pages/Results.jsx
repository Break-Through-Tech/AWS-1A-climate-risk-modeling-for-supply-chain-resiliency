import { TIER_STYLE, TierPill } from '../lib/tiers.jsx'
import shapBar from '../../../reports/figures/shap/xgboost/bar.png'
import shapBeeswarm from '../../../reports/figures/shap/xgboost/beeswarm.png'
import shapSsta from '../../../reports/figures/shap/xgboost/dependence_ssta.png'
import shapSstaLag3 from '../../../reports/figures/shap/xgboost/dependence_ssta_lag3.png'
import shapWestWind from '../../../reports/figures/shap/xgboost/dependence_west_pac_zwind_anom.png'
import shapCoolWaterfall from '../../../reports/figures/shap/xgboost/waterfall_correct_extreme_cool.png'
import shapMissedWarmWaterfall from '../../../reports/figures/shap/xgboost/waterfall_missed_extreme_warm.png'
import shapComparison from '../../../reports/figures/shap/comparison/feature_share_comparison.png'
import lgbBar from '../../../reports/figures/shap/lightgbm/bar.png'
import lgbBeeswarm from '../../../reports/figures/shap/lightgbm/beeswarm.png'
import lgbDepHumidity from '../../../reports/figures/shap/lightgbm/dependence_humidity.png'
import lgbDepSstaRoll6 from '../../../reports/figures/shap/lightgbm/dependence_ssta_roll6.png'
import lgbDepSsta from '../../../reports/figures/shap/lightgbm/dependence_ssta.png'
import lgbDepWestWind from '../../../reports/figures/shap/lightgbm/dependence_west_pac_zwind_anom.png'
import lgbWfNeg2 from '../../../reports/figures/shap/lightgbm/waterfall_-2_-125_1995-11.png'
import lgbWfZero170Jul from '../../../reports/figures/shap/lightgbm/waterfall_0_-170_1994-07.png'
import lgbWfZero170Aug from '../../../reports/figures/shap/lightgbm/waterfall_0_-170_1994-08.png'

const BASELINES = [
  {
    label: 'ALWAYS "NEUTRAL"',
    score: '0.132',
    note: 'A model that never predicts an extreme',
  },
  {
    label: 'PERSISTENCE BASELINE',
    score: '0.353',
    note: '"In 3 months it\'ll look like today": the bar to beat',
  },
]

const MODELS = [
  {
    name: 'XGBoost',
    subtitle: 'Residual model with calibrated thresholds',
    macroF1: '0.358',
    deltaText: '+0.005 vs persistence',
    deltaPositive: true,
    tiers: [
      { tier: 'Extreme Cool', score: 0.31, max: 0.7 },
      { tier: 'Moderate Cool', score: 0.45, max: 0.7 },
      { tier: 'Neutral', score: 0.65, max: 0.7 },
      { tier: 'Moderate Warm', score: 0.34, max: 0.7 },
      { tier: 'Extreme Warm', score: 0.05, max: 0.7 },
    ],
    wins: [
      'Beats persistence overall: 0.358 vs 0.353',
      'Catches extreme cooling better: F1 0.31 vs 0.28 for persistence',
      'No location shortcut: no latitude/longitude inputs',
      'Small and stable: 40 shallow trees',
    ],
    losses: [
      'Extreme warm F1 is only 0.05: it predicted cooling for 15 of 17 cases',
      "Can't forecast fast warming: predicted change never exceeds +0.70 °C",
      'Uses only 8 of its 16 features',
      'Slightly behind persistence on moderate tiers: 0.45 vs 0.46 (cool), 0.34 vs 0.38 (warm)',
    ],
    shap: [
      { label: "Today's anomaly", value: 0.124, max: 0.15, unit: '°C' },
      { label: 'Anomaly 3 months ago', value: 0.061, max: 0.15, unit: '°C' },
      { label: 'Western Pacific wind', value: 0.041, max: 0.15, unit: '°C' },
    ],
    shapSource: 'From XGBoost SHAP notebook',
  },
  {
    name: 'LightGBM',
    subtitle: 'Delta version (predicts the 3-month change) · pre-fine-tuning baseline',
    macroF1: '0.296',
    deltaText: '−0.057 vs persistence',
    deltaPositive: false,
    tiers: [
      { tier: 'Extreme Cool', score: 0.13, max: 0.7 },
      { tier: 'Moderate Cool', score: 0.44, max: 0.7 },
      { tier: 'Neutral', score: 0.69, max: 0.7 },
      { tier: 'Moderate Warm', score: 0.23, max: 0.7 },
      { tier: 'Extreme Warm', score: 0.0, max: 0.7 },
    ],
    wins: [
      'Best on Neutral: F1 0.69 (XGBoost 0.65)',
      'Highest accuracy: 54.5% (XGBoost 51.8%, persistence 52.5%)',
    ],
    losses: [
      'Below persistence overall: 0.296 vs 0.353',
      'Rarely flags extremes: Extreme cool 0.13, Extreme warm 0.00',
    ],
    shap: [
      { label: "Today's anomaly", value: 0.14, max: 0.15, unit: '°C' },
      { label: '6-month average SSTA', value: 0.10, max: 0.15, unit: '°C' },
      { label: 'Humidity', value: 0.05, max: 0.15, unit: '°C' },
    ],
    shapSource: 'From LightGBM SHAP notebook',
  },
]

const HEAD_TO_HEAD = [
  { tier: 'Extreme Cool', persistence: '0.28', xgboost: '0.31', lightgbm: '0.13', cases: '110' },
  { tier: 'Moderate Cool', persistence: '0.46', xgboost: '0.45', lightgbm: '0.44', cases: '408' },
  { tier: 'Neutral', persistence: '0.65', xgboost: '0.65', lightgbm: '0.69', cases: '757' },
  { tier: 'Moderate Warm', persistence: '0.38', xgboost: '0.34', lightgbm: '0.23', cases: '237' },
  { tier: 'Extreme Warm', persistence: '0.00', xgboost: '0.05', lightgbm: '0.00', cases: '17' },
]

function MetricBar({ value, max, color }) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100))
  return (
    <div className="results-bar-track">
      <div className="results-bar-fill" style={{ width: `${pct}%`, background: color }} />
    </div>
  )
}

export default function Results() {
  return (
    <>
      <section className="section page-heading">
        <p className="kicker">Results</p>
        <h1>XGBoost vs LightGBM, side by side</h1>
        <p className="lead">
          Validation years 1994–96. Scored on macro F1, which weighs all 5 risk tiers equally so rare extremes
          count. XGBoost leads overall validation performance and is selected as the final model.
        </p>
        <span className="soon results-status-pill">Final model: XGBoost</span>
      </section>

      <section className="section results-section">
        <div className="results-baselines">
          {BASELINES.map((item) => (
            <article className="panel" key={item.label}>
              <div className="results-card-top">
                <span className="results-eyebrow">{item.label}</span>
              </div>
              <p className="results-big-stat">{item.score}</p>
              <p className="muted">{item.note}</p>
            </article>
          ))}
        </div>

        <div className="results-models">
          {MODELS.map((model) => (
            <article className="panel results-model-card" key={model.name}>
              <div className="results-card-top">
                <div>
                  <h2 className="subhead">{model.name}</h2>
                  <p className="muted">{model.subtitle}</p>
                </div>
              </div>

              <div className="results-macro-row">
                <span className="results-big-stat">{model.macroF1}</span>
                <div>
                  <div className="results-eyebrow">Macro F1</div>
                  <span className={`results-delta ${model.deltaPositive ? 'is-pos' : 'is-neg'}`}>
                    {model.deltaText}
                  </span>
                </div>
              </div>

              <div className="results-block">
                <h3 className="results-block-title">F1 by risk tier</h3>
                {model.tiers.map((row) => (
                  <div className="results-metric-row" key={row.tier}>
                    <span>{row.tier}</span>
                    <MetricBar value={row.score} max={row.max} color={TIER_STYLE[row.tier].bg} />
                    <strong>{row.score.toFixed(2)}</strong>
                  </div>
                ))}
              </div>

              <div className="results-block">
                <h3 className="results-block-title results-wins-title">Wins</h3>
                <ul className="results-list">
                  {model.wins.map((w) => (
                    <li key={w}>{w}</li>
                  ))}
                </ul>
              </div>

              <div className="results-block">
                <h3 className="results-block-title results-losses-title">Losses</h3>
                <ul className="results-list">
                  {model.losses.map((l) => (
                    <li key={l}>{l}</li>
                  ))}
                </ul>
              </div>

              <div className="results-block">
                <div className="results-card-top">
                  <h3 className="results-block-title">Top drivers (SHAP)</h3>
                    <span className="results-badge">{model.shapSource}</span>
                </div>
                  {model.shap.map((driver) => (
                    <div className="results-metric-row" key={driver.label}>
                      <span>{driver.label}</span>
                      <MetricBar value={driver.value} max={driver.max} color="var(--accent)" />
                      <strong>
                        {driver.value.toFixed(3)} {driver.unit}
                      </strong>
                    </div>
                  ))}
              </div>
            </article>
          ))}
        </div>

        <div className="panel results-table-wrap">
          <h2 className="subhead">Head to head by risk tier (F1)</h2>
          <table className="results-table">
            <thead>
              <tr>
                <th>Risk tier</th>
                <th>Persistence</th>
                <th>XGBoost</th>
                <th>LightGBM</th>
                <th>Validation cases</th>
              </tr>
            </thead>
            <tbody>
              {HEAD_TO_HEAD.map((r) => (
                <tr key={r.tier}>
                  <td>
                    <TierPill tier={r.tier} />
                  </td>
                  <td>{r.persistence}</td>
                  <td className="results-highlight">{r.xgboost}</td>
                  <td>{r.lightgbm}</td>
                  <td>{r.cases}</td>
                </tr>
              ))}
              <tr className="results-summary-row">
                <td>
                  <strong>Macro F1</strong>
                </td>
                <td>
                  <strong>0.353</strong>
                </td>
                <td className="results-highlight">
                  <strong>0.358</strong>
                </td>
                <td>
                  <strong>0.296</strong>
                </td>
                <td>
                  <strong>1,529</strong>
                </td>
              </tr>
            </tbody>
          </table>
          <p className="hint results-footnote">
            Baseline and XGBoost metrics come from the repo docs; persistence and LightGBM per-tier F1 come from model_Lightgbm_training.ipynb (LightGBM = delta version,
            before fine-tuning). Test years (1997–98) are reported after the final model is frozen.
          </p>
        </div>

        <div className="results-shap-section">
          <div className="results-shap-heading">
            <div>
              <p className="results-eyebrow">Model explainability</p>
              <h2 className="subhead">What drives the XGBoost forecast?</h2>
            </div>
            <span className="results-badge">Validation set · 1994–1996</span>
          </div>

          <div className="panel results-shap-explainer">
            <p>
              SHAP explains the model’s 3-month <strong>temperature change</strong>, not the final risk tier.
              Each feature shifts the predicted change warmer or cooler; calibrated thresholds convert that
              change into a tier afterwards.
            </p>
            <div className="results-shap-formula">
              base prediction <span>+</span> sum of SHAP contributions <span>=</span> predicted Δ
            </div>
          </div>

          <div className="results-shap-grid">
            <article className="panel results-shap-card results-shap-card-wide">
              <div className="results-card-top">
                <div>
                  <h3 className="results-block-title">1. Global feature importance</h3>
                  <p className="muted">Average impact on the predicted 3-month change</p>
                </div>
                <span className="results-badge">Mean |SHAP| · °C</span>
              </div>
              <figure className="results-shap-figure">
                <img src={shapBar} alt="XGBoost SHAP average feature importance bar chart" />
              </figure>
              <p className="results-shap-caption">
                Today’s SSTA has the largest average effect—about <strong>0.12 °C</strong>, roughly twice the
                next feature.
              </p>
              <p className="credit">
                Chart: Dharaa LNU · <code>model_explainability.ipynb</code>
              </p>
            </article>

            <article className="panel results-shap-card">
              <div className="results-card-top">
                <div>
                  <h3 className="results-block-title">2. Direction of effects</h3>
                  <p className="muted">How feature values push predictions warmer or cooler</p>
                </div>
              </div>
              <figure className="results-shap-figure">
                <img src={shapBeeswarm} alt="XGBoost SHAP beeswarm plot" />
              </figure>
              <p className="results-shap-caption">
                High current SSTA pushes the forecast cooler; high western Pacific wind anomalies push it warmer.
              </p>
              <p className="credit">
                Chart: Dharaa LNU · <code>model_explainability.ipynb</code>
              </p>
            </article>

            <article className="panel results-shap-card">
              <div className="results-card-top">
                <div>
                  <h3 className="results-block-title">Key findings</h3>
                  <p className="muted">What the explanations show</p>
                </div>
              </div>
              <ul className="results-shap-findings">
                <li>
                  <strong>Pull-back toward normal</strong>{' '}
                  <span>Warm readings push the model toward cooling; cold readings push toward warming.</span>
                </li>
                <li>
                  <strong>Western Pacific wind signal</strong>{' '}
                  <span>Westerly wind anomalies provide the main warm early-warning signal outside the buoy.</span>
                </li>
                <li>
                  <strong>Small effective feature set</strong>{' '}
                  <span>Only 8 of 16 features are used, while El Niño and basin indices overlap with SSTA.</span>
                </li>
                <li>
                  <strong>No location shortcut</strong>{' '}
                  <span>No latitude, longitude, or site identifiers are included.</span>
                </li>
              </ul>
            </article>
          </div>

          <details className="more-charts">
            <summary>
              <span className="summary-title">XGBoost SHAP charts (dependence &amp; waterfall charts)</span>
              <span className="summary-count">5 charts</span>
            </summary>
            <div className="more-grid">
              <article className="more-item">
                <figure className="chart-card">
                  <img src={shapSsta} alt="SHAP dependence plot for current SSTA" />
                </figure>
                <h3>Dependence: ssta</h3>
                <p>Current sea surface temperature anomaly vs. SHAP impact (strongest reverse relationship).</p>
                <p className="credit">
                  Chart: Dharaa LNU · <code>model_explainability.ipynb</code>
                </p>
              </article>

              <article className="more-item">
                <figure className="chart-card">
                  <img src={shapSstaLag3} alt="SHAP dependence plot for SSTA from three months ago" />
                </figure>
                <h3>Dependence: ssta_lag3</h3>
                <p>Sea surface temperature anomaly three months prior vs. SHAP impact.</p>
                <p className="credit">
                  Chart: Dharaa LNU · <code>model_explainability.ipynb</code>
                </p>
              </article>

              <article className="more-item">
                <figure className="chart-card">
                  <img src={shapWestWind} alt="SHAP dependence plot for western Pacific wind anomaly" />
                </figure>
                <h3>Dependence: west_pac_zwind_anom</h3>
                <p>Western Pacific zonal wind anomaly vs. SHAP impact (external warming signal).</p>
                <p className="credit">
                  Chart: Dharaa LNU · <code>model_explainability.ipynb</code>
                </p>
              </article>

              <article className="more-item">
                <figure className="chart-card">
                  <img src={shapCoolWaterfall} alt="SHAP waterfall for a correct Extreme Cool prediction" />
                </figure>
                <h3>Correct Extreme Cool prediction</h3>
                <p>Waterfall breakdown showing how feature contributions aligned for a successful Extreme Cool forecast.</p>
                <p className="credit">
                  Chart: Dharaa LNU · <code>model_explainability.ipynb</code>
                </p>
              </article>

              <article className="more-item">
                <figure className="chart-card">
                  <img src={shapMissedWarmWaterfall} alt="SHAP waterfall for a missed Extreme Warm prediction" />
                </figure>
                <h3>Missed Extreme Warm prediction (buoy 0_-170, July 1994)</h3>
                <p>
                  Warm current SSTA created a large cooling push while recent warming momentum in{' '}
                  <code>ssta_change3</code> received little weight, despite an actual change of +2.34 °C.
                </p>
                <p className="credit">
                  Chart: Dharaa LNU · <code>model_explainability.ipynb</code>
                </p>
              </article>
            </div>
          </details>

          <article className="panel results-shap-card">
            <div className="results-card-top">
              <div>
                <p className="results-eyebrow">Cross-model SHAP comparison</p>
                <h3 className="results-block-title">Which features each model relies on</h3>
                <p className="muted">Share of each model’s total feature impact (%)</p>
              </div>
              <span className="results-badge">XGBoost vs LightGBM</span>
            </div>
            <figure className="results-shap-figure results-shap-figure-compact">
              <img
                src={shapComparison}
                alt="Feature share comparison between XGBoost and LightGBM"
              />
            </figure>
            <p className="results-shap-caption">
              XGBoost concentrates most of its impact in <strong>ssta</strong>, <strong>ssta_lag3</strong>, and{' '}
              <strong>west_pac_zwind_anom</strong>, whereas LightGBM distributes share across{' '}
              <strong>ssta</strong>, <strong>ssta_roll6</strong>, <strong>humidity</strong>, and{' '}
              <strong>west_pac_zwind_anom</strong>.
            </p>
            <p className="credit">
              Chart: Jennifer Yamashita · <code>model_Lightgbm_training.ipynb</code>
            </p>
          </article>

          <details className="more-charts">
            <summary>
              <span className="summary-title">LightGBM SHAP charts (bar, beeswarm, dependence &amp; waterfalls)</span>
              <span className="summary-count">9 charts</span>
            </summary>
            <div className="more-grid">
              <article className="more-item">
                <figure className="chart-card">
                  <img src={lgbBar} alt="LightGBM SHAP bar chart" />
                </figure>
                <h3>LightGBM global importance</h3>
                <p>Mean feature impact across validation samples for the LightGBM delta model.</p>
                <p className="credit">
                  Chart: Jennifer Yamashita · <code>model_Lightgbm_training.ipynb</code>
                </p>
              </article>

              <article className="more-item">
                <figure className="chart-card">
                  <img src={lgbBeeswarm} alt="LightGBM SHAP beeswarm plot" />
                </figure>
                <h3>LightGBM beeswarm</h3>
                <p>Feature values and directional impact across validation predictions.</p>
                <p className="credit">
                  Chart: Jennifer Yamashita · <code>model_Lightgbm_training.ipynb</code>
                </p>
              </article>

              <article className="more-item">
                <figure className="chart-card">
                  <img src={lgbDepSsta} alt="LightGBM dependence plot for ssta" />
                </figure>
                <h3>Dependence: ssta</h3>
                <p>Current sea surface temperature anomaly vs. SHAP impact.</p>
                <p className="credit">
                  Chart: Jennifer Yamashita · <code>model_Lightgbm_training.ipynb</code>
                </p>
              </article>

              <article className="more-item">
                <figure className="chart-card">
                  <img src={lgbDepSstaRoll6} alt="LightGBM dependence plot for ssta_roll6" />
                </figure>
                <h3>Dependence: ssta_roll6</h3>
                <p>Six-month rolling SSTA average vs. SHAP impact.</p>
                <p className="credit">
                  Chart: Jennifer Yamashita · <code>model_Lightgbm_training.ipynb</code>
                </p>
              </article>

              <article className="more-item">
                <figure className="chart-card">
                  <img src={lgbDepHumidity} alt="LightGBM dependence plot for humidity" />
                </figure>
                <h3>Dependence: humidity</h3>
                <p>Humidity feature values vs. SHAP impact.</p>
                <p className="credit">
                  Chart: Jennifer Yamashita · <code>model_Lightgbm_training.ipynb</code>
                </p>
              </article>

              <article className="more-item">
                <figure className="chart-card">
                  <img src={lgbDepWestWind} alt="LightGBM dependence plot for west_pac_zwind_anom" />
                </figure>
                <h3>Dependence: west_pac_zwind_anom</h3>
                <p>Western Pacific zonal wind anomaly vs. SHAP impact.</p>
                <p className="credit">
                  Chart: Jennifer Yamashita · <code>model_Lightgbm_training.ipynb</code>
                </p>
              </article>

              <article className="more-item">
                <figure className="chart-card">
                  <img src={lgbWfNeg2} alt="LightGBM waterfall plot for buoy -2_-125, November 1995" />
                </figure>
                <h3>Waterfall: buoy -2_-125 (Nov 1995)</h3>
                <p>Local feature contributions for the November 1995 case at buoy -2_-125.</p>
                <p className="credit">
                  Chart: Jennifer Yamashita · <code>model_Lightgbm_training.ipynb</code>
                </p>
              </article>

              <article className="more-item">
                <figure className="chart-card">
                  <img src={lgbWfZero170Jul} alt="LightGBM waterfall plot for buoy 0_-170, July 1994" />
                </figure>
                <h3>Waterfall: buoy 0_-170 (Jul 1994)</h3>
                <p>Local feature contributions for the July 1994 case at buoy 0_-170.</p>
                <p className="credit">
                  Chart: Jennifer Yamashita · <code>model_Lightgbm_training.ipynb</code>
                </p>
              </article>

              <article className="more-item">
                <figure className="chart-card">
                  <img src={lgbWfZero170Aug} alt="LightGBM waterfall plot for buoy 0_-170, August 1994" />
                </figure>
                <h3>Waterfall: buoy 0_-170 (Aug 1994)</h3>
                <p>Local feature contributions for the August 1994 case at buoy 0_-170.</p>
                <p className="credit">
                  Chart: Jennifer Yamashita · <code>model_Lightgbm_training.ipynb</code>
                </p>
              </article>
            </div>
          </details>

          <div className="panel results-shap-limitations">
            <div>
              <p className="results-eyebrow">Limits and next steps</p>
              <h3 className="results-block-title">SHAP describes the residual model, not final tier accuracy</h3>
            </div>
            <p className="muted">
              Predicted changes remain within −0.87 to +0.70 °C, while actual changes reach +2.95 °C.
              Momentum and interaction features are candidates for improving fast warming forecasts.
            </p>
          </div>
        </div>
      </section>
    </>
  )
}