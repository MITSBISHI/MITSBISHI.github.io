// Works out whether the sun is up, on the device, so no location or internet is needed.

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

/** place is [latitude, longitude]. Without one, night is 7pm to 7am. */
export function isNight(date, place) {
  if (!place) {
    const h = date.getHours();
    return h >= 19 || h < 7;
  }
  // Sunrise and sunset are when the sun's top edge meets the horizon.
  return sunElevation(date, ...place) < -0.833;
}
