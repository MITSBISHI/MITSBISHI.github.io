# Dementia Clock

A large, clear clock that shows the time, time of day, day and date in English and 19 Indian languages. It is made for people living with dementia and the people who support them.

It works without internet after the first visit and uses no external libraries, analytics or services. Its fonts are stored with it.

This is a general day and date clock, not a medical device. It shows whatever time the device is set to.

## Set it up

1. Open the site on the device while it is connected to the internet. Wait about a minute so that it can save itself.
2. Use the browser's **Add to Home Screen** or **Install** option to open it full screen.
3. Press the globe to choose the languages and place. The clock and the settings menus can be in different languages, such as a Gujarati clock with English settings. Press the gear for the display type and other settings.
   On an iPhone or iPad, open the clock from its new icon while still online, wait another minute, and choose the settings there. The icon does not share settings or its offline copy with Safari.
4. Turn on **Lock settings** to prevent accidental changes. To open locked settings, press and hold the gear for 2 seconds, or hold Enter on a keyboard or remote. The globe still works when settings are locked, unless you also turn on **Lock language and place too**. Then hold it in the same way.
5. Turn off the device's own auto-lock or sleep setting. **Keep screen on** helps, but not every browser supports it.
6. Turn off the internet and reopen the clock to check that it starts offline.

## Layouts

| Layout | What it shows |
| --- | --- |
| Large, with picture | The day, the part of the day with a picture, the time and the date, filling the screen. This is the default. |
| Day and picture only | The day and the part of the day with a picture, for people who find the time confusing. |
| Classic | The original layout, with the time first and no picture. |

On a screen shaped like an iPad on its side, the large layout puts a bigger picture beside the day and the part of the day, with the time below. It works out the sizes from the screen and the words on show. Other screens keep the four lines.

In the first two, the gear and globe hide after 10 seconds. Touch the screen, move the mouse or press a key to bring them back.

The word and picture for the part of the day follow the sun, using the place under the globe:

| Part | Starts | Limits |
| --- | --- | --- |
| Morning | Sunrise | 5am to 9am |
| Afternoon | Noon | |
| Evening | Sunset | 4pm to 6pm |
| Night | Half an hour after sunset | 9pm to 10pm |

The limits keep the words sensible in midsummer and midwinter. To use other times, set **Times of day** to **Set my own**. If no place is known, the parts start at 5am, noon, 5pm and 9pm.

The pictures have not been tested with people who have dementia, so check that they make sense to the person using the clock.

**Show date**, in settings, can be turned off. In the large layout, the other lines then grow to fill the space on wide screens. On an upright phone they already reach both sides, so they stay the same size. The day of the week stays.

**Numbers**, under the globe, switches between a language's own numerals and 0 to 9. Tamil starts with 0 to 9.

## Display types

| Type | Use it for |
| --- | --- |
| Standard | Phones, tablets, computers and TVs. Light or dark, or automatic by sunrise and sunset. |
| OLED | OLED screens. Always black, with slightly dimmer text that moves a few pixels every two minutes to reduce burn-in. |
| E-ink | E-readers and e-ink monitors. Always black on white, with no seconds, greys or animation. |

The clock works anywhere in the world. It shows the time the device is set to, so set the right time zone on the device itself.

For the parts of the day and the automatic light and dark theme, sunrise and sunset are calculated on the device. By default they go by the device's time zone. In a large country, choose the country and nearest city from the globe button for better accuracy. Location is never requested.

## Limitations

- The browser must be about as new as Safari 12, from 2018, so an iPad needs iOS 12.2 or later. Older e-readers and TVs may not work.
- Browsers that cannot name countries themselves, such as Safari before 14.1, list them in English.
- By time zone alone, sunrise can be out by an hour or more in places far from the zone's main city.
- The translations need checking by fluent speakers. Text that has no translation appears in English.
- Bodo and Manipuri are hidden until their days, months and times of day are translated.

## Making changes

There is no build step. Serve the folder with any web server, for example `python3 -m http.server`, and open `http://localhost:8000`.

- **Tests:** run `node --test` (Node 22.7 or later, nothing to install).
- **New files:** add every file the clock needs to the list in `sw.js`, or it will be missing offline.
- **Older browsers:** the clock supports Safari 12, so avoid newer features unless there is a fallback. `tests/offline.test.mjs` catches the common ones.
- **English text:** edit `assets/js/english.js`. Other languages are in `config/languages`.
- **Fonts:** Bold Noto files, one for each script, in `assets/fonts`. If you add or change one, update `OFL.txt` there too.
- **Places:** `assets/js/places.js` and `config/country_names.json` are made by `tools/build_places.py` from public domain data. Edit the script, not the files.
- **Updates:** devices look for changes every six hours and switch over at about 3am, or when the page is hidden.

## Licences

| Resource | Source | Licence |
| --- | --- | --- |
| Code, translations, app icon and time-of-day pictures | This project | [MIT](LICENSE) |
| Fonts in `assets/fonts` | [Noto](https://github.com/notofonts), packaged by [Fontsource](https://fontsource.org) | [SIL Open Font License 1.1](assets/fonts/OFL.txt) |
| Cities in `assets/js/places.js` | [Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/) | Public domain |
| Time zones in `assets/js/places.js`, and `config/country_names.json` | [tz database](https://www.iana.org/time-zones) | Public domain |
