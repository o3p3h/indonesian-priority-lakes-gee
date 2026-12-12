// SKRIP EKSPOR RASTER LANDSAT 8/9 CLEAN RGB TERFILTER AWAN (PER DANAU 2017-2025)

// 1. PANGGIL ASSET 4 DANAU
var lakes = [
  {fc: ee.FeatureCollection('projects/seismic-ground-431113-q3/assets/toba_aoi'),       name: 'Toba'},
  {fc: ee.FeatureCollection('projects/seismic-ground-431113-q3/assets/maninjau_aoi'),   name: 'Maninjau'},
  {fc: ee.FeatureCollection('projects/seismic-ground-431113-q3/assets/rawapening_aoi'), name: 'Rawapening'},
  {fc: ee.FeatureCollection('projects/seismic-ground-431113-q3/assets/limboto_aoi'),    name: 'Limboto'}
];

var startMonth = 6; // Juni
var endMonth   = 8; // Agustus
var yearList   = [2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025];

// Filter Awan Landsat (QA_PIXEL) dan Kalibrasi Reflektansi RGB LANDSAT C2 L2
function maskLandsatCloudsRGB(img) {
  var qa = img.select('QA_PIXEL');
  // Bit 1: Dilated Cloud | Bit 2: Cirrus | Bit 3: Cloud | Bit 4: Cloud Shadow
  var mask = qa.bitwiseAnd(1 << 1).eq(0)
    .and(qa.bitwiseAnd(1 << 2).eq(0))
    .and(qa.bitwiseAnd(1 << 3).eq(0))
    .and(qa.bitwiseAnd(1 << 4).eq(0));
  
  // Filter Awan Sentinel-2 (QA60) dan Seleksi Band RGB (B4, B3, B2)
function maskS2cloudsRGB(img) {
  var qa = img.select('QA60');
  // Bit 10 = Opaque clouds, Bit 11 = Cirrus clouds
  var mask = qa.bitwiseAnd(1 << 10).eq(0).and(qa.bitwiseAnd(1 << 11).eq(0));
  return img.select(['B4', 'B3', 'B2']).updateMask(mask).copyProperties(img, ['system:time_start']);
}
  
  // Scale Factor Standar USGS Collection 2 Level 2 Surface Reflectance
  var rgb = img.select(['SR_B4', 'SR_B3', 'SR_B2'])
    .multiply(0.0000275)
    .add(-0.2)
    .toFloat()
    .updateMask(mask);
  return rgb.copyProperties(img, ['system:time_start']);
}

// Dummy Fallback Untuk Mencegah Error Jika Area Tertutup Awan Penuh
var dummyRGB = ee.Image.constant([0, 0, 0])
  .rename(['SR_B4', 'SR_B3', 'SR_B2'])
  .toFloat()
  .selfMask();
var dummyRGB = ee.Image.constant([0, 0, 0]).rename(['B4', 'B3', 'B2']).toFloat().selfMask();

// Ekspor per Danau dan per Tahun
lakes.forEach(function(lakeObj) {
  var lakeGeom = lakeObj.fc.geometry();
  var lakeName = lakeObj.name;
  var l8 = ee.ImageCollection('LANDSAT/LC08/C02/T1_L2')
    .filterBounds(lakeGeom)
    .filter(ee.Filter.calendarRange(startMonth, endMonth, 'month'))
    .map(maskLandsatCloudsRGB);
  var l9 = ee.ImageCollection('LANDSAT/LC09/C02/T1_L2')
    .filterBounds(lakeGeom)
    .filter(ee.Filter.calendarRange(startMonth, endMonth, 'month'))
    .map(maskLandsatCloudsRGB);
  var landsatCol = l8.merge(l9);
  yearList.forEach(function(y) {
    var sDate = ee.Date.fromYMD(y, startMonth, 1);
    var eDate = ee.Date.fromYMD(y, endMonth, 31);
    var filtered = landsatCol.filterDate(sDate, eDate);
    var rgbComp = ee.ImageCollection([dummyRGB])
      .merge(filtered)
      .median()
      .select(['SR_B4', 'SR_B3', 'SR_B2'])
      .clip(lakeGeom);
lakes.forEach(function(lakeObj) {
  var lakeGeom = lakeObj.fc.geometry();
  var lakeName = lakeObj.name;
  yearList.forEach(function(y) {
    var sDate = ee.Date.fromYMD(y, startMonth, 1);
    var eDate = ee.Date.fromYMD(y, endMonth, 31);
    var s2Filtered = ee.ImageCollection('COPERNICUS/S2_SR_HARMONIZED')
      .filterBounds(lakeGeom)
      .filterDate(sDate, eDate)
      .map(maskS2cloudsRGB);
    var rgbComp = ee.ImageCollection([dummyRGB])
      .merge(s2Filtered)
      .median()
      .select(['B4', 'B3', 'B2'])
      .clip(lakeGeom);

//Ekspor
    Export.image.toDrive({
      image: rgbComp,
      description: lakeName + '_Landsat_Clean_RGB_' + y,
      folder: 'GEE_Landsat_Clean_RGB_' + lakeName,
      scale: 30,
      region: lakeGeom,
      fileFormat: 'GeoTIFF',
      crs: 'EPSG:4326',
      maxPixels: 1e9
    });
  });
});
    Export.image.toDrive({
      image: rgbComp,
      description: lakeName + '_RGB_' + y,
      folder: 'GEE_Clean_RGB_' + lakeName,
      scale: 10, // Resolusi murni 10m
      region: lakeGeom,
      fileFormat: 'GeoTIFF',
      crs: 'EPSG:4326',
      maxPixels: 1e9
    });
  });
});
