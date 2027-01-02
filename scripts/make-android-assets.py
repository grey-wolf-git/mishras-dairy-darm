#!/usr/bin/env python3
"""Generates the Android launcher icons and splash screens from the brand icon
(public/icon-maskable-512.png). Run with: python3 scripts/make-android-assets.py"""
from PIL import Image, ImageDraw

RES = 'android/app/src/main/res'
ICON = 'public/icon-maskable-512.png'
SPLASH_BG = (0xee, 0xf5, 0xea)
BRAND_BG = (0x01, 0x59, 0x22)

icon = Image.open(ICON).convert('RGBA')


def rounded(size, radius_fraction):
    img = icon.resize((size, size), Image.LANCZOS)
    s = size * 4
    r = round(s * radius_fraction)
    mask = Image.new('L', (s, s), 0)
    d = ImageDraw.Draw(mask)
    d.rectangle((r, 0, s - r - 1, s - 1), fill=255)
    d.rectangle((0, r, s - 1, s - r - 1), fill=255)
    for cx, cy in ((r, r), (s - r - 1, r), (r, s - r - 1), (s - r - 1, s - r - 1)):
        d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=255)
    mask = mask.resize((size, size), Image.LANCZOS)
    out = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    out.paste(img, (0, 0), mask)
    return out


# Legacy launcher icons (mdpi 48dp .. xxxhdpi 192dp), same rounded green tile
# as the web app icon.
DENSITIES = {'mdpi': 48, 'hdpi': 72, 'xhdpi': 96, 'xxhdpi': 144, 'xxxhdpi': 192}
for density, size in DENSITIES.items():
    d = f'{RES}/mipmap-{density}'
    rounded(size, 0.26).save(f'{d}/ic_launcher.png')
    rounded(size, 0.5).save(f'{d}/ic_launcher_round.png')
    # Adaptive foreground is 108dp with the art in the middle 66dp safe zone;
    # the brand art sits in the middle ~61% of the maskable icon, so scaling the
    # whole tile to 108dp keeps it inside the safe zone.
    fg = round(size * 108 / 48)
    icon.resize((fg, fg), Image.LANCZOS).save(f'{d}/ic_launcher_foreground.png')

# Adaptive icon: brand-green background, logo foreground.
open(f'{RES}/drawable/ic_launcher_background.xml', 'w').write(
    '''<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="108dp"
    android:height="108dp"
    android:viewportWidth="108"
    android:viewportHeight="108">
  <path android:fillColor="#015922" android:pathData="M0,0h108v108h-108z" />
</vector>
'''
)
adaptive = '''<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@drawable/ic_launcher_background"/>
    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>
</adaptive-icon>
'''
open(f'{RES}/mipmap-anydpi-v26/ic_launcher.xml', 'w').write(adaptive)
open(f'{RES}/mipmap-anydpi-v26/ic_launcher_round.xml', 'w').write(adaptive)
open(f'{RES}/values/ic_launcher_background.xml', 'w').write(
    '''<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="ic_launcher_background">#015922</color>
</resources>
'''
)


def splash(width, height):
    img = Image.new('RGB', (width, height), SPLASH_BG)
    side = round(min(width, height) * 0.42)
    art = icon.resize((side, side), Image.LANCZOS)
    img.paste(art, ((width - side) // 2, (height - side) // 2), art)
    return img


for density, (w, h) in {
    'mdpi': (320, 480),
    'hdpi': (480, 800),
    'xhdpi': (720, 1280),
    'xxhdpi': (960, 1600),
    'xxxhdpi': (1280, 1920),
}.items():
    splash(w, h).save(f'{RES}/drawable-port-{density}/splash.png')
    splash(h, w).save(f'{RES}/drawable-land-{density}/splash.png')
# Default splash used by the launch theme on API < 31 and as fallback.
splash(480, 320).save(f'{RES}/drawable/splash.png')

# Android 12+ splash icon: the brand logo with a transparent margin so the
# system's circular mask never clips it.
canvas, inner = 512, 360
s = Image.new('RGBA', (canvas, canvas), (0, 0, 0, 0))
s.paste(icon.resize((inner, inner), Image.LANCZOS), ((canvas - inner) // 2, (canvas - inner) // 2))
s.save(f'{RES}/drawable/splash_icon.png')

# Window background behind the webview while it loads.
open(f'{RES}/values/colors.xml', 'w').write(
    '''<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="colorPrimary">#088f31</color>
    <color name="colorPrimaryDark">#088f31</color>
    <color name="colorAccent">#088f31</color>
    <color name="splashBackground">#eef5ea</color>
</resources>
'''
)
print('android assets written')
