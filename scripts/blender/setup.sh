#!/bin/bash
# Blender가 든 시험 환경 만들기. Vercel Sandbox(iad1, 인터넷 허용) 안에서 관리자 권한으로 실행한 뒤 스냅샷(만료 없음)을 남긴다.
# 스냅샷 번호를 lib/blender.ts의 SNAPSHOT에 적는다. 버전을 바꾸면 lib/blender.ts의 BLENDERS도 고친다.
set -e
apt-get update -qq
apt-get install -y -qq xz-utils libx11-6 libxrender1 libxxf86vm1 libxfixes3 libxi6 libxkbcommon0 libsm6 libice6 libgl1 libegl1 libwayland-client0 libwayland-cursor0 libwayland-egl1 libdecor-0-0
cd /tmp
for v in ${@:-4.5.18 5.2.6 5.3.1}; do
  s=${v%.*}; f=blender-$v-linux-x64.tar.xz; u=https://download.blender.org/release/Blender$s
  curl -sfLO "$u/$f"; curl -sfL "$u/blender-$v.sha256" | grep "$f" | sha256sum -c -
  mkdir -p "/opt/blender/$s"; tar xf "$f" -C "/opt/blender/$s" --strip-components=1; rm "$f"
done
for b in /opt/blender/*/blender; do "$b" --version | head -1; done
