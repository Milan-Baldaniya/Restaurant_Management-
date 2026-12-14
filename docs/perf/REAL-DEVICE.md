# Real phone test (for the owner)

Why: the computer harness (`scripts/perf`) only imitates a cheap phone. This test measures a real one, so we know how close the imitation is. You do it twice: once now (before the speed work) and once at the end. Each session takes about 30 minutes.

You do not need to change anything in the app. Everything below works on the live site as it is today.

## What you need

- A real Android phone, ideally a Galaxy A15-class one (Samsung A-series, Redmi, Vivo Y). Not your newest phone.
- The phone's USB cable (one that carries data, not a charge-only cable).
- This computer with Chrome, Node and the project folder (`restaurant_management`).
- Android "platform-tools" (this gives the `adb` command). Download "SDK Platform-Tools for Windows" from developer.android.com, unzip it, and either add the folder to PATH or run `adb` from inside that folder.
- A WhatsApp chat with yourself (or a friend) to send the QR link.

## Before you start (5 minutes)

1. Charge the phone above 50 percent. Let it cool if it feels warm.
2. Turn **Battery saver OFF** and turn any **VPN OFF**. Do not use "Data saver" in Chrome.
3. Close every other app on the phone (swipe them away from the recent-apps screen).
4. Use mobile data (Jio, Airtel or Vi, the SIM people really use), not office Wi-Fi, and turn Wi-Fi off. Note how many signal bars you have. If the signal is very weak, move and try again.
5. Make sure Chrome (not Samsung Internet) is the phone's browser and is up to date.

## Turn on USB debugging (one time)

6. On the phone: **Settings > About phone > Software information**, then tap **Build number** 7 times. The phone says "You are now a developer".
7. Go back to **Settings > Developer options** and turn on **USB debugging**.
8. Plug the phone into the computer. On the phone, tap **Allow** on the "Allow USB debugging?" question (tick "Always allow from this computer").
9. On the computer, open PowerShell and check the phone is seen:
   ```
   adb devices
   ```
   You should see one line ending in `device` (not `unauthorized`). If it says `unauthorized`, look at the phone and tap Allow.

## Note the phone details

10. Write these down (they go into `notes.md`, step 19):
    ```
    adb shell getprop ro.product.model
    adb shell getprop ro.build.version.release
    ```
    Then on the phone open Chrome and type `chrome://version` in the address bar. Write down the Chrome version number and the line that starts with "User Agent".

## Connect the computer to Chrome on the phone

11. On the phone, open Chrome and leave it open on any page.
12. On the computer run:
    ```
    adb forward tcp:9222 localabstract:chrome_devtools_remote
    ```
13. On the computer open Chrome and go to `chrome://inspect/#devices`. You should see your phone and its open tabs. If you do, the connection works. (You do not have to click anything there.)

## The pages to test

Test these four, in this order:

| # | Page | How to open it |
|---|---|---|
| 1 | Guest menu (the most important) | The QR link of a table, for example Raju table 2. It looks like `https://www.restonu.in/r/raju?menu=v2&table=2&t=...`. Get it by scanning the table's QR with your computer's phone camera app or ask for the full link. |
| 2 | Sign-in page | `https://www.restonu.in/admin/login` |
| 3 | Company sign-in page | `https://www.restonu.in/platform/login` |
| 4 | The home page | `https://www.restonu.in/` |

Pages that need a sign-in (admin, kitchen) are optional. If you want them, sign in on the phone first and add `--disable-storage-reset` to the Lighthouse command below.

## One run by hand, from a real WhatsApp message (5 minutes, do this first)

14. Send the guest QR link (page 1) to yourself in WhatsApp.
15. On the phone: clear Chrome's data for the site (Chrome menu, **Settings > Privacy and security > Delete browsing data > Cached images and files + Cookies and site data > Delete**).
16. Open WhatsApp, tap the link. Watch the screen and count how many seconds pass until you see the first dish photo and until you can tap a dish. Write both numbers in `notes.md`. Write also whether the link opened in Chrome or in an in-app window.

## Five cold runs per page with Lighthouse (about 25 minutes)

"Cold" means nothing is saved from an earlier visit. The helper `scripts/perf/real-device.mjs` clears everything the site stored in the phone's Chrome before each run, then runs Lighthouse with no imitation at all (the real phone and the real network are the test). It rests 30 seconds between runs so the phone does not get hot.

17. In PowerShell go to the project folder and choose the results folder (replace `<model>` and `<date>`, for example `a15` and `2026-12-15`):
    ```
    cd C:/Users/MILAN/Downloads/restaurant_management
    $dir = "docs/perf/results/real-device-<model>-<date>"
    ```
    Then run page 1 (put the full link, with its `t=` secret, in the quotes). Do not touch the phone while it runs; the page opens and closes on its own:
    ```
    node scripts/perf/real-device.mjs "https://www.restonu.in/r/raju?menu=v2&table=2&t=PASTE-THE-TOKEN" --name guest --out $dir
    ```
    It prints one line per run (LCP, FCP, TBT, CLS) and saves `guest-run1.json` to `guest-run5.json` and `guest-summary.json`.
18. Repeat step 17 for the other pages, changing the link and `--name`:
    ```
    node scripts/perf/real-device.mjs "https://www.restonu.in/admin/login" --name admin-login --out $dir
    node scripts/perf/real-device.mjs "https://www.restonu.in/platform/login" --name platform-login --out $dir
    node scripts/perf/real-device.mjs "https://www.restonu.in/" --name home --out $dir
    ```
    (For a page that needs you signed in, sign in on the phone first and add `--keep-storage` so the sign-in is not erased.)
19. Create the file `notes.md` in that same folder and write: phone model, Android version, Chrome version, the User Agent line, the network (operator and signal bars), battery level, the two hand-timed numbers from step 16, and anything odd (a call came in, the phone got hot, a run failed).

Plan B if the helper does not work on your computer: run Lighthouse by hand, five times, and clear the site's data on the phone between runs (Chrome menu > Settings > Privacy and security > Delete browsing data):
```
npx lighthouse "<link>" --port=9222 --screenEmulation.disabled --throttling-method=provided --only-categories=performance --output=json --output-path="$dir/guest-run1.json"
```

## One recording of what the phone is doing (5 minutes)

20. On the computer, in Chrome open `chrome://inspect/#devices`. Under your phone's open tab click **inspect**. A DevTools window opens.
21. Click the **Performance** tab. Do NOT turn on any throttling there (leave "No throttling", the real phone is the limit).
22. On the phone clear the site data again (step 15). In DevTools tick **Screenshots**, click the **reload** (circle arrow) button in the Performance tab ("Start profiling and reload page"), wait until the page is fully shown, then stop the recording.
23. Click **Save profile...** and save it as `$dir\guest-trace.json`. Do the same for `/admin/login` if you have time (`admin-login-trace.json`).

## Finish

24. Unplug is fine now. The files in `docs/perf/results/real-device-<model>-<date>/` are what matters: 20 Lighthouse files (4 pages x 5 runs), 1 or 2 trace files, and `notes.md`.
25. Tell Claude "the real-device files are saved" and give the folder name. Claude reads them, compares the phone with the computer imitation (the profiles in `scripts/perf/profiles.mjs`), and corrects the "floor" slowdown if the phone turns out slower or faster than the imitation.

## If something goes wrong

- `adb devices` shows nothing: try another USB port or cable, unplug and plug again, and make sure the phone screen is unlocked.
- `unauthorized`: tap Allow on the phone.
- Lighthouse says "unable to connect": run the `adb forward` line (step 12) again; Chrome on the phone must be open.
- One run looks far worse than the others: a call, a notification or a hot phone. Repeat that run; keep all five numbers you trust.
- Never post these files anywhere public: the guest link contains a table secret.
