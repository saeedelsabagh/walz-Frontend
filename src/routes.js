export const ADMIN_PATH='/wz-b7638825aaf9721e089bd15884f76376761d0ed97b59452bf698b31cfba0d3a8';
export const ADMIN_KEY_PATH='/wz-af53b7b2e766434c067270ee8b829047d75fe50a964cc7ff2a2ec129ee658918';

export function routeView(pathname=window.location.pathname){
  if(pathname===ADMIN_PATH)return 'admin';
  if(pathname===ADMIN_KEY_PATH)return 'adminKeySettings';
  if(pathname==='/admin'||pathname==='/admin/'||pathname.startsWith('/wz-')||pathname==='/admin-key-settings')return 'notFound';
  return 'home';
}
