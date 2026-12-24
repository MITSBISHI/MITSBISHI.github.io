// Works out whether the sun is up, on the device, so no location or internet is needed.

const REGIONS = {
  south: [51.5, -0.13],
  midlands: [52.48, -1.9],
  north: [54.0, -1.9],
  scotland: [56.2, -3.9],
  wales: [52.3, -3.7],
  ni: [54.6, -6.6]
};

const RAD = Math.PI / 180;

/** Height of the sun above the horizon, in degrees (accurate to a small fraction of a degree). */
export function sunElevation(date, lat, lon) {
  const days = date.getTime() / 86400000 - 10957.5; // days since noon UTC, 1 January 2000
  const anomaly = (357.529 + 0.98560028 * days) * RAD;
  const longitude =
    (280.459 + 0.98564736 * days + 1.915 * Math.sin(anomaly) + 0.02 * Math.sin(2 * anomaly)) * RAD;
  const tilt = (23.439 - 0.00000036 * days) * RAD;

  const declination = Math.asin(Math.sin(tilt) * Math.sin(longitude));
  const rightAscension = Math.atan2(Math.cos(tilt) * Math.sin(longitude), Math.cos(longitude));
  const siderealTime = (280.46062 + 360.98564737 * days + lon) * RAD;
  const hourAngle = siderealTime - rightAscension;

  return Math.asin(
    Math.sin(lat * RAD) * Math.sin(declination) +
    Math.cos(lat * RAD) * Math.cos(declination) * Math.cos(hourAngle)
  ) / RAD;
}

export function isNight(date, region) {
  const place = REGIONS[region];
  if (!place) {
    const h = date.getHours();
    return h >= 19 || h < 7;
  }
  // Sunrise and sunset are when the sun's top edge meets the horizon.
  return sunElevation(date, ...place) < -0.833;
}
