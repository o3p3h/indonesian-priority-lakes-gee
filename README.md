# GEE Scripts: Satellite-Derived Optical and Thermal Patterns Across Four Indonesian National Priority Lakes
Repository of Google Earth Engine (GEE) JavaScript codes accompanying the manuscript:
> **Satellite-Derived Optical and Thermal Patterns Across Four Indonesian National Priority Lakes**  
> Maheswara Geger Riano, Alvin Pratama Putra, Yaumin Nisa, Nadia Asyila, Yusuf Qowiy, Sony Nugratama Hijrawadi, & Tri Wandi Januar  
> *Universitas Negeri Jakarta*

## Repository Structure
- `scripts/01_optical_thermal_composites.js`: Preprocessing, cloud masking (`QA60` & `QA_PIXEL`), JRC surface water masking (`occurrence > 5%`), thermal validity filtering (`15–35°C`), and June–August (JJA) median compositing for NDCI, NDTI, and LST (2017–2025).
- `scripts/02_rgb_visual_quality_control.js`: Generation of raw and cloud-masked true-color RGB composites (`B4-B3-B2`) for visual quality screening of residual cloud contamination across Lakes Toba, Maninjau, Rawa Pening, and Limboto.
- `scripts/03_mann_kendall_sens_slope.ipynb`: Non-parametric Mann-Kendall trend test and Sen's slope estimator in Python evaluating 2017–2025 annual time-series of optical/thermal indicators and CHIRPS precipitation across the four lakes.

## Satellite Datasets Used (GEE Data Catalog)
- **Sentinel-2 MSI Level-2A Harmonized:** `COPERNICUS/S2_SR_HARMONIZED`
- **Landsat 8 OLI/TIRS Collection 2 Level-2:** `LANDSAT/LC08/C02/T1_L2`
- **Landsat 9 OLI-2/TIRS-2 Collection 2 Level-2:** `LANDSAT/LC09/C02/T1_L2`
- **JRC Global Surface Water v1.4:** `JRC/GSW1_4/GlobalSurfaceWater`

## Replication Note
Lake boundary polygons in the scripts reference private GEE user assets (`projects/seismic-ground-431113-q3/assets/...`). To reproduce the workflow, replace the `ee.FeatureCollection(...)` asset paths with your own lake boundary geometries.
