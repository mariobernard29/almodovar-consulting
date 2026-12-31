// Datos generales del sitio. Cambia aquí y se actualiza en todas las páginas.
export const SITE = {
  name: 'Almodóvar Consultores',
  tagline: 'Transformamos tu operación hoy',
  phone: '668 139 01 01',
  phoneIntl: '+52 668 139 01 01', // para buscadores
  whatsapp: 'https://wa.me/526681390101', // lleva 52 para que WhatsApp abra la conversación
  email: 'asesoria@almodovarconsultores.com',
  city: 'Guadalajara, Jalisco',
  instagram: 'https://www.instagram.com/almodovarconsultores',
};

/** Datos del aviso de privacidad. La ley pide identidad y domicilio del responsable:
 *  pon aquí el nombre o razón social y el domicilio completos. Cambia la fecha con cada modificación. */
export const LEGAL = {
  responsable: 'Almodóvar Consultores',
  domicilio: 'Guadalajara, Jalisco, México',
  avisoFecha: '30 de diciembre de 2026',
};

/** El formulario lo recibe Netlify Forms (formulario "contacto") y de ahí se avisa por correo.
 *  El correo que recibe los avisos se cambia en Netlify: Forms > Form notifications.
 *  Si se deja vacío, el sitio ofrece al visitante mandar el mensaje desde su correo. */
export const FORM_ENDPOINT = '/';

export const NAV = [
  ['Servicios', '/servicios'],
  ['Nosotros', '/nosotros'],
  ['Conceptos', '/conceptos'],
];
