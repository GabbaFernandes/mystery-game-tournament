#!/usr/bin/python3
"""Abre o Mystery Game Tournament (o atalho da Steam aponta para ca)."""
import os
B=os.path.dirname(os.path.realpath(__file__))
env={k:v for k,v in os.environ.items() if k not in('LD_PRELOAD','LD_LIBRARY_PATH','ELECTRON_RUN_AS_NODE')}
os.execve(f'{B}/electron/electron',['electron',f'{B}/app'],env)
