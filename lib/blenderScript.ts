/** Blender 안에서 도는 시험. 설치 → 켜기 → 끄기 → 다시 켜기를 하고 결과를 JSON으로 남긴다. 기능을 실행하지는 않는다. */
export const RUN_PY = String.raw`
import bpy, addon_utils, sys, json, re, zipfile, traceback, os
src, out = sys.argv[sys.argv.index("--") + 1:][:2]
R = {"step": "install", "err": "", "at": "", "ops": 0, "panels": 0, "left": 0, "ver": bpy.app.version_string}
def save():
    with open(out, "w") as f: json.dump(R, f)
def fail(e, tb=None):
    fr = [f for f in traceback.extract_tb(tb or e.__traceback__) if "addons" in f.filename or "extensions" in f.filename]
    fr = [f for f in fr if "/scripts/modules/" not in f.filename and "/addons_core/" not in f.filename]
    R["err"] = (type(e).__name__ + ": " + str(e)).strip()[:600]
    if fr: R["at"] = "%s:%d" % (re.sub(r"^.*?/(addons|user_default)/", "", fr[-1].filename), fr[-1].lineno)
    save(); bpy.ops.wm.quit_blender(); sys.exit(0)
def mine(base): return [c for c in base.__subclasses__() if (c.__module__ or "").split(".")[:len(mod.split("."))] == mod.split(".") and getattr(c, "is_registered", False)]
save()
bad = []
def on_err(ex=None): bad.append(sys.exc_info()[1] or ex or RuntimeError("unknown"))
try:
    names, mf = [], None
    if src.endswith(".zip"):
        with zipfile.ZipFile(src) as z:
            names = [n for n in z.namelist() if not n.startswith("__MACOSX")]
            mf = min((n for n in names if n.split("/")[-1] == "blender_manifest.toml"), key=len, default=None)
            text = z.read(mf).decode("utf-8", "replace") if mf else ""
    if mf:
        import tomllib
        mod = "bl_ext.user_default." + str(tomllib.loads(text).get("id", ""))
        bpy.ops.extensions.package_install_files(filepath=src, repo="user_default", enable_on_install=False, overwrite=True)
    else:
        if not src.endswith(".zip"): mod = os.path.basename(src)[:-3]
        else:
            top = sorted({n.split("/")[0] for n in names if n.endswith("/__init__.py") and n.count("/") == 1}) or sorted(n[:-3] for n in names if n.endswith(".py") and "/" not in n)
            if not top or top == ["__init__"]: raise RuntimeError("NO_FOLDER")
            mod = top[0]
        bpy.ops.preferences.addon_install(filepath=src, overwrite=True)
    addon_utils.modules_refresh()
    if mod not in {m.__name__ for m in addon_utils.modules()}: raise RuntimeError("NOT_FOUND")
    R["step"] = "enable"; save()
    if addon_utils.enable(mod, default_set=True, handle_error=on_err) is None or bad: fail(bad[0] if bad else RuntimeError("NOT_ENABLED"))
    R["ops"], R["panels"] = len(mine(bpy.types.Operator)), len(mine(bpy.types.Panel))
    bpy.context.view_layer.update()
    R["step"] = "disable"; save()
    addon_utils.disable(mod, default_set=True, handle_error=on_err)
    if bad: fail(bad[0])
    R["left"] = sum(len(mine(b)) for b in (bpy.types.Operator, bpy.types.Panel, bpy.types.Menu))
    R["step"] = "again"; save()
    if addon_utils.enable(mod, default_set=True, handle_error=on_err) is None or bad: fail(bad[0] if bad else RuntimeError("NOT_ENABLED"))
    R["step"] = "done"; save()
except SystemExit: raise
except BaseException as e: fail(e)
`
/** 버전마다 새 설정 폴더에서 차례로 돌린다. 멈춘 애드온은 90초 뒤 끊는다. */
export const RUN_SH = String.raw`cd "$1"; f="$2"; shift 2
for v in "$@"; do
  b=/opt/blender/$v/blender; [ -x "$b" ] || continue
  export BLENDER_USER_RESOURCES="$PWD/user-$v" HOME="$PWD/home-$v"; mkdir -p "$BLENDER_USER_RESOURCES" "$HOME"
  timeout -k 5 55 "$b" -b --factory-startup --offline-mode -P run.py -- "$PWD/$f" "$PWD/out-$v.json" > "log-$v.txt" 2>&1; c=$?
  [ -s "out-$v.json" ] || echo '{}' > "out-$v.json"
  echo "@@$v $c $(head -c 4000 "out-$v.json" | tr -d '\n')"
  echo "@!$v $(grep -m1 '^ERROR' "log-$v.txt" | sed "s#$PWD/##g" | head -c 300)"
done
`
/** Blender가 든 환경 준비. 내려받은 파일은 Blender 공식 SHA-256과 맞는지 확인한다. */
export const SETUP_SH = String.raw`set -e
apt-get update -qq
apt-get install -y -qq xz-utils libx11-6 libxrender1 libxxf86vm1 libxfixes3 libxi6 libxkbcommon0 libsm6 libice6 libgl1 libegl1 libwayland-client0 libwayland-cursor0 libwayland-egl1 libdecor-0-0
cd /tmp
for v in "$@"; do
  s=\${v%.*}; f=blender-$v-linux-x64.tar.xz; u=https://download.blender.org/release/Blender$s
  curl -sfLO "$u/$f"; curl -sfL "$u/blender-$v.sha256" | grep "$f" | sha256sum -c -
  mkdir -p "/opt/blender/$s"; tar xf "$f" -C "/opt/blender/$s" --strip-components=1; rm "$f"
done
for b in /opt/blender/*/blender; do "$b" --version > /dev/null; done
`.replaceAll('\\$', '$')
