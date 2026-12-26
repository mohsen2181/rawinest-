# Native Arabic Letter Audio Recording Guide

Record each of the 28 Arabic letters clearly in **Modern Standard Arabic (Fusha)** (~1–2 seconds per clip, quiet room, warm friendly tone).

Save as `.mp3` and upload directly to S3 — **RawiNest will play your studio recordings automatically with zero code changes!**

```bash
aws s3 sync ./letters/ s3://storrytelling-mycloudhomelab-click-mvp/audio/letters/ \
  --content-type "audio/mpeg" \
  --cache-control "public, max-age=31536000, immutable"
```

| File | Letter | Name | IPA |
| :--- | :--- | :--- | :--- |
| `alif.mp3` | أ | أَلِف | `/ʔ/` |
| `ba.mp3` | ب | بَاء | `/b/` |
| `ta.mp3` | ت | تَاء | `/t/` |
| `tha.mp3` | ث | ثَاء | `/θ/` |
| `jeem.mp3` | ج | جِيم | `/d͡ʒ/` |
| `ha.mp3` | ح | حَاء | `/ħ/` |
| `kha.mp3` | خ | خَاء | `/x/` |
| `dal.mp3` | د | دَال | `/d/` |
| `dhal.mp3` | ذ | ذَال | `/ð/` |
| `ra.mp3` | ر | رَاء | `/r/` |
| `zay.mp3` | ز | زَاي | `/z/` |
| `sin.mp3` | س | سِين | `/s/` |
| `shin.mp3` | ش | شِين | `/ʃ/` |
| `sad.mp3` | ص | صَاد | `/sˤ/` |
| `dad.mp3` | ض | ضَاد | `/dˤ/` |
| `ta-emph.mp3` | ط | طَاء | `/tˤ/` |
| `dha-emph.mp3` | ظ | ظَاء | `/ðˤ/` |
| `ayn.mp3` | ع | عَيْن | `/ʕ/` |
| `ghayn.mp3` | غ | غَيْن | `/ɣ/` |
| `fa.mp3` | ف | فَاء | `/f/` |
| `qaf.mp3` | ق | قَاف | `/q/` |
| `kaf.mp3` | ك | كَاف | `/k/` |
| `lam.mp3` | ل | لَام | `/l/` |
| `mim.mp3` | م | مِيم | `/m/` |
| `nun.mp3` | ن | نُون | `/n/` |
| `ha-soft.mp3` | هـ | هَاء | `/h/` |
| `waw.mp3` | و | وَاو | `/w/` |
| `ya.mp3` | ي | يَاء | `/j/` |
