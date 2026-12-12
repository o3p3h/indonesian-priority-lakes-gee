// Skrip Untuk Mendapatkan Raster LST, NDTI, NDCI, dan Chl-a Tahunan (2017-2025)
// Metodologi: Lakshmi et al. (2026)

// Panggil Aset dan Pengaturan Indikator
var toba       = ee.FeatureCollection('projects/seismic-ground-431113-q3/assets/toba_aoi');
var maninjau   = ee.FeatureCollection('projects/seismic-ground-431113-q3/assets/maninjau_aoi');
var rawapening = ee.FeatureCollection('projects/seismic-ground-431113-q3/assets/rawapening_aoi');
var limboto    = ee.FeatureCollection('projects/seismic-ground-431113-q3/assets/limboto_aoi');

// Memilih Indikator dan Danau Apa yang Mau di-Execute
var selectedAOI   = limboto;          // Pilihan: toba, maninjau, rawapening, limboto
var lakeName      = 'Limboto';   // Pilihan: Toba, Maninjau, Rawapening, Limboto
var activeModule  = 'MODIS_CHLA';        // Pilihan: 'LST', 'NDTI', 'NDCI', 'MODIS_CHLA'

// Pengaturan Waktunya
var lakeGeom   = selectedAOI.geometry();
var startMonth = 6; // Juni
var endMonth   = 8; // Agustus
var yearList   = [2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025];

// Visualisasi Batas AOI
Map.centerObject(selectedAOI, 10);
Map.addLayer(selectedAOI.style({color: 'red', fillColor: '00000000'}), {}, 'Batas AOI ' + lakeName);

// WATER MASKING (JRC OCCURRENCE > 5%)
var jrc = ee.Image('JRC/GSW1_4/GlobalSurfaceWater');
var waterMaskJRC = jrc.select('occurrence').gt(5);

// Pemrosesan Landsat 8/9 LST (°C)
function processLST(img) {
  var lst = img.select('ST_B10').multiply(0.00341802).add(149.0).subtract(273.15).rename('LST');
  var validTemp = lst.gte(15).and(lst.lte(35));
  return lst.updateMask(validTemp).updateMask(waterMaskJRC).copyProperties(img, ['system:time_start']);
}

// Pemrosesan Sentinel-2 NDTI (Kekeruhan)
function processNDTI(img) {
  var qa = img.select('QA60');
  var mask = qa.bitwiseAnd(1 << 10).eq(0).and(qa.bitwiseAnd(1 << 11).eq(0));
  var ndti = img.normalizedDifference(['B4', 'B3']).rename('NDTI');
  return ndti.updateMask(mask).updateMask(waterMaskJRC).copyProperties(img, ['system:time_start']);
}

// Pemrosesan Sentinel-2 NDCI (Klorofil-a)
function processNDCI(img) {
  var qa = img.select('QA60');
  var mask = qa.bitwiseAnd(1 << 10).eq(0).and(qa.bitwiseAnd(1 << 11).eq(0));
  var ndci = img.normalizedDifference(['B5', 'B4']).rename('NDCI');
  return ndci.updateMask(mask).updateMask(waterMaskJRC).copyProperties(img, ['system:time_start']);
}

// Pemrosesan MODIS Aqua Chlorophyll-a (chlor_a)
function processModis(img) {
  var chla = img.select('chlor_a');
  return chla.updateMask(waterMaskJRC).copyProperties(img, ['system:time_start']);
}


// Konfigurasi
var imageCol, exportScale, visParams, bandName;
if (activeModule === 'LST') {
  var l8 = ee.ImageCollection('LANDSAT/LC08/C02/T1_L2').filterBounds(lakeGeom).filter(ee.Filter.calendarRange(startMonth, endMonth, 'month')).map(processLST);
  var l9 = ee.ImageCollection('LANDSAT/LC09/C02/T1_L2').filterBounds(lakeGeom).filter(ee.Filter.calendarRange(startMonth, endMonth, 'month')).map(processLST);
  imageCol = l8.merge(l9);
  exportScale = 30;
  bandName = 'LST';
  visParams = {min: 20, max: 32, palette: ['blue', 'yellow', 'red']};
} else if (activeModule === 'NDTI') {
  imageCol = ee.ImageCollection('COPERNICUS/S2_SR_HARMONIZED').filterBounds(lakeGeom).filter(ee.Filter.calendarRange(startMonth, endMonth, 'month')).filter(ee.Filter.lt('CLOUDY_PIXEL_PERCENTAGE', 80)).map(processNDTI);
  exportScale = 20;
  bandName = 'NDTI';
  visParams = {min: -0.5, max: 0.0, palette: ['blue', 'white', 'brown']};
} else if (activeModule === 'NDCI') {
  imageCol = ee.ImageCollection('COPERNICUS/S2_SR_HARMONIZED').filterBounds(lakeGeom).filter(ee.Filter.calendarRange(startMonth, endMonth, 'month')).filter(ee.Filter.lt('CLOUDY_PIXEL_PERCENTAGE', 80)).map(processNDCI);
  exportScale = 20;
  bandName = 'NDCI';
  visParams = {min: -0.1, max: 0.1, palette: ['blue', 'white', 'green']};
} else if (activeModule === 'MODIS_CHLA') {
  imageCol = ee.ImageCollection('NASA/OCEANDATA/MODIS-Aqua/L3SMI').filterBounds(lakeGeom).filter(ee.Filter.calendarRange(startMonth, endMonth, 'month')).map(processModis);
  exportScale = 4638;
  bandName = 'chlor_a';
  visParams = {min: 0.1, max: 2.0, palette: ['blue', 'white', 'green']};
}

// Visualisasi
var sample2024 = imageCol.filterDate('2024-06-01', '2024-08-31').median().clip(lakeGeom);
Map.addLayer(sample2024, visParams, activeModule + ' ' + lakeName + ' (2024)');

// Ekspor
yearList.forEach(function(y) {
  var sDate = ee.Date.fromYMD(y, startMonth, 1);
  var eDate = ee.Date.fromYMD(y, endMonth, 31);
  var annualComp = imageCol.filterDate(sDate, eDate).median().select(bandName).clip(lakeGeom);
  Export.image.toDrive({
    image: annualComp,
    description: lakeName + '_' + activeModule + '_' + y,
    folder: 'ACD',
    scale: exportScale,
    region: lakeGeom,
    fileFormat: 'GeoTIFF',
    crs: 'EPSG:4326',
    maxPixels: 1e9
  });
});
