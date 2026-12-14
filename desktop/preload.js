'use strict';

const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('nomosDesktop', {
  isDesktopApp: true,
  platform: process.platform,
  serverUrl: 'http://127.0.0.1:8000',
});
