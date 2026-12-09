import React from 'react'
import ReactDOM from 'react-dom/client'
import { HashRouter, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout.jsx'
import BuoyMap from './pages/buoy-map/BuoyMap.jsx'
import ComingSoon from './pages/ComingSoon.jsx'
import Eda from './pages/Eda.jsx'
import Forecast from './pages/Forecast.jsx'
import Home from './pages/home/Home.jsx'
import Results from './pages/Results.jsx'
import './styles.css'

// HashRouter keeps every page working on a static host (GitHub Pages, S3)
// without server-side rewrite rules.
ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <HashRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="buoy-map" element={<BuoyMap />} />
          <Route path="forecast" element={<Forecast />} />
          <Route path="results" element={<Results />} />
          <Route path="eda" element={<Eda />} />
          <Route path="*" element={<ComingSoon title="Page not found" />} />
        </Route>
      </Routes>
    </HashRouter>
  </React.StrictMode>,
)
