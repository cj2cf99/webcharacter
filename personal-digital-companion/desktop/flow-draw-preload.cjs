const {contextBridge, ipcRenderer} = require('electron');

contextBridge.exposeInMainWorld('feiyueFlowDraw', {
  run: (action, args) => ipcRenderer.invoke('flow-draw:action', action, args),
  onChanged: callback => ipcRenderer.on('flow-draw:changed', () => callback()),
});
