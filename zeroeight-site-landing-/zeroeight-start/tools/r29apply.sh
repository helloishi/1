#!/bin/zsh
# r29apply.sh : fresh copy of the master -> sys-src, apply r29, build to sys-build
set -e
Q=~/dev/zeroeight-qa
python3 $Q/patches/r29_src/make.py
rm -rf $Q/designer/sys-src && cp -R ~/dev/08:start $Q/designer/sys-src
python3 $Q/patches/r29_design.py $Q/designer/sys-src
python3 $Q/bundle.py $Q/designer/sys-src $Q/designer/sys-build/start
