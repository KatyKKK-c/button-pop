import shutil
import sys
import zipfile

# Insert classes.dex into an APK that aapt2 already filled with resources/assets.
base, dex, out = sys.argv[1:4]
shutil.copyfile(base, out)
with zipfile.ZipFile(out, "a", zipfile.ZIP_DEFLATED) as apk:
    apk.write(dex, "classes.dex")
print("added classes.dex to", out)
