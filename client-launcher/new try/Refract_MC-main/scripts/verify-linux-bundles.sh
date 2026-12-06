#!/usr/bin/env bash
set -euo pipefail

bundle="${1:-apps/tauri/src-tauri/target/release/bundle}"
app_binary="${APP_BINARY:-refract}"
app_identifier="${APP_IDENTIFIER:-com.refract}"
app_product_name="${APP_PRODUCT_NAME:-Refract}"
app_window_title="${APP_WINDOW_TITLE:-VLYO}"
verify_deb="${VERIFY_DEB:-true}"
verify_rpm="${VERIFY_RPM:-true}"
if [[ -n "${APPIMAGE_PATH:-}" ]]; then
  appimages=("$APPIMAGE_PATH")
else
  mapfile -t appimages < <(find "$bundle/appimage" -maxdepth 1 -type f -name '*.AppImage' -print)
fi
debs=()
if [[ "$verify_deb" == "true" ]]; then
  mapfile -t debs < <(find "$bundle/deb" -maxdepth 1 -type f -name '*.deb' -print)
fi
rpms=()
if [[ "$verify_rpm" == "true" ]]; then
  mapfile -t rpms < <(find "$bundle/rpm" -maxdepth 1 -type f -name '*.rpm' -print)
fi

kinds=(appimage)
if [[ "$verify_deb" == "true" ]]; then
  kinds+=(deb)
fi
if [[ "$verify_rpm" == "true" ]]; then
  kinds+=(rpm)
fi
for kind in "${kinds[@]}"; do
  case "$kind" in
    appimage) count="${#appimages[@]}" ;;
    deb) count="${#debs[@]}" ;;
    rpm) count="${#rpms[@]}" ;;
  esac
  if [[ "$count" -ne 1 ]]; then
    echo "Expected exactly one $kind bundle in $bundle; found $count." >&2
    exit 1
  fi
done

verify_listing() {
  local listing="$1"
  local format="$2"
  grep -Fq "/usr/bin/$app_binary" <<<"$listing" || {
    echo "$format package is missing usr/bin/$app_binary." >&2
    return 1
  }
  grep -Eq '(^|/)usr/share/applications/[^/]+\.desktop$' <<<"$listing" || {
    echo "$format package is missing its desktop entry." >&2
    return 1
  }
  grep -Fq "/apps/$app_identifier.png" <<<"$listing" || {
    echo "$format package is missing the $app_identifier application icon." >&2
    return 1
  }
}

if [[ "$verify_deb" == "true" ]]; then
  deb_listing="$(dpkg-deb --contents "${debs[0]}")"
  verify_listing "$deb_listing" deb
  deb_package="$(dpkg-deb --field "${debs[0]}" Package)"
  deb_version="$(dpkg-deb --field "${debs[0]}" Version)"
  test -n "$deb_package" && test -n "$deb_version"
fi

if [[ "$verify_rpm" == "true" ]]; then
  rpm_listing="$(rpm -qpl "${rpms[0]}")"
  verify_listing "$rpm_listing" rpm
  rpm_package="$(rpm -qp --queryformat '%{NAME}' "${rpms[0]}")"
  rpm_version="$(rpm -qp --queryformat '%{VERSION}' "${rpms[0]}")"
  test -n "$rpm_package" && test -n "$rpm_version"
fi

appimage="$(realpath "${appimages[0]}")"
test -f "$appimage"
chmod +x "$appimage"
test -x "$appimage"
file "$appimage" | grep -q 'ELF'
extract_dir="$(mktemp -d)"
trap 'rm -rf "$extract_dir"' EXIT
(cd "$extract_dir" && "$appimage" --appimage-extract >/dev/null)
appdir="$extract_dir/squashfs-root"
test -x "$appdir/usr/bin/$app_binary"
if ldd "$appdir/usr/bin/$app_binary" | grep -q 'not found'; then
  echo "The AppImage executable has unresolved shared-library dependencies." >&2
  exit 1
fi
desktop_file="$(find "$appdir/usr/share/applications" -maxdepth 1 -name '*.desktop' -print -quit)"
test -n "$desktop_file"
grep -Fxq "Name=$app_product_name" "$desktop_file"
grep -Fxq "Icon=$app_identifier" "$desktop_file"
desktop-file-validate "$desktop_file"
icon_file="$(find "$appdir/usr/share/icons/hicolor" -path "*/apps/$app_identifier.png" -print -quit)"
test -n "$icon_file"

if find "$appdir" \( -type d \( -name .git -o -name node_modules -o -name tests \) \
  -o -type f \( -name '.env' -o -name '.env.*' -o -name '*.map' -o -name '*.rs' -o -name '*.ts' -o -name '*.tsx' \) \) \
  -print -quit | grep -q .; then
  echo "The AppImage contains source, development, or secret-config files." >&2
  exit 1
fi

smoke_startup() {
  local name="$1"
  shift
  local log
  log="$(mktemp)"
  set +e
  timeout --signal=TERM --kill-after=5s 45s \
    xvfb-run -a dbus-run-session -- \
    bash -c '
      log="$1"
      app_window_title="$2"
      shift 2
      env LIBGL_ALWAYS_SOFTWARE=1 WEBKIT_DISABLE_DMABUF_RENDERER=1 "$@" >"$log" 2>&1 &
      app_pid=$!
      for _ in $(seq 1 30); do
        if xdotool search --onlyvisible --name "$app_window_title" >/dev/null 2>&1; then
          sleep 2
          if ! kill -0 "$app_pid" 2>/dev/null; then
            wait "$app_pid"
            status=$?
            cat "$log" >&2
            echo "Application exited while loading its frontend (status $status)." >&2
            exit 1
          fi
          kill -TERM "$app_pid"
          if wait "$app_pid"; then
            status=0
          else
            status=$?
          fi
          if [[ "$status" -ne 0 && "$status" -ne 143 ]]; then
            cat "$log" >&2
            echo "Application shutdown failed with status $status." >&2
            exit 1
          fi
          exit 0
        fi
        if ! kill -0 "$app_pid" 2>/dev/null; then
          wait "$app_pid"
          status=$?
          cat "$log" >&2
          echo "Application exited before showing its window (status $status)." >&2
          exit 1
        fi
        sleep 1
      done
      cat "$log" >&2
      kill -TERM "$app_pid" 2>/dev/null || true
      wait "$app_pid" || true
      echo "Application did not show its window within 30 seconds." >&2
      exit 1
    ' _ "$log" "$app_window_title" "$@"
  local status=$?
  set -e
  if [[ "$status" -ne 0 ]]; then
    cat "$log" >&2
    rm -f "$log"
    echo "$name startup smoke test failed with status $status." >&2
    return 1
  fi
  rm -f "$log"
  echo "$name opened its native window under Xvfb."
}

integration_data="$extract_dir/integration-data"
config_home="$extract_dir/config-home"
mkdir -p "$integration_data"
mkdir -p "$config_home"
if ss -H -ltn 'sport = :5180' | grep -q .; then
  echo "Port 5180 is listening; the production smoke test must not use a dev server." >&2
  exit 1
fi
XDG_CONFIG_HOME="$config_home" XDG_DATA_HOME="$integration_data" \
  smoke_startup "AppImage" env APPIMAGE_EXTRACT_AND_RUN=1 "$appimage"
test -f "$integration_data/applications/$app_identifier.desktop"
test -f "$integration_data/icons/hicolor/256x256/apps/$app_identifier.png"
desktop-file-validate "$integration_data/applications/$app_identifier.desktop"
