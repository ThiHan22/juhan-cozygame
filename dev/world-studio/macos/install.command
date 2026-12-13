#!/bin/sh
# The installed app points to tracked launcher logic in this checkout.
set -eu
templates=$(CDPATH= cd -- "$(/usr/bin/dirname "$0")" && pwd -P)
project=$(CDPATH= cd -- "$templates/../../.." && pwd -P)
destination=${1:-$(/usr/bin/dirname "$project")/Sweet Home World Studio.app}
case "$destination" in
  /*.app) ;;
  *) echo 'Choose an absolute destination ending in .app.' >&2; exit 1;;
esac
if [ -e "$destination" ]; then
  existing=$(/usr/libexec/PlistBuddy -c 'Print CFBundleIdentifier' "$destination/Contents/Info.plist" 2>/dev/null || true)
  if [ "$existing" != 'local.sweet-home.world-studio' ]; then
    echo "An unrelated item already exists at $destination" >&2
    exit 1
  fi
fi
/bin/mkdir -p "$destination/Contents/MacOS" "$destination/Contents/Resources"
/usr/bin/install -m 644 "$templates/Info.plist" "$destination/Contents/Info.plist"
/usr/bin/install -m 755 "$templates/WorldStudio" "$destination/Contents/MacOS/WorldStudio"
printf '%s\n' "$project" > "$destination/Contents/Resources/project-path"
/usr/bin/touch "$destination"
echo "$destination"
