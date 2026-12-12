const page=document.body.dataset.view, params=new URLSearchParams(location.search),blended=params.get('model')==='blend',retail=blended?altRetail:baseRetail;
const el = id => document.getElementById(id);
