export const SERVICES = [
  {
    slug: 'diagnostico-operativo', photo: ['sesion', 'Sesión de trabajo alrededor de una mesa con reportes', '50% 50%', 1600, 1066], shot: 'patio',
    title: 'Diagnóstico y evaluación operativa',
    line: 'Vemos cómo trabaja hoy tu operación y dónde se está yendo el dinero.',
    intro: 'Antes de proponer cambios, recorremos tu operación contigo. Observamos el flujo real de materiales e información, hablamos con quienes lo hacen todos los días y revisamos los datos que ya tienes.',
    signs: ['Sabes que algo cuesta de más, pero no exactamente qué.', 'Cada área tiene una versión distinta del mismo problema.', 'Se toman decisiones sin datos confiables.'],
    work: [
      ['Levantamiento en sitio', 'Recorrido de almacén, compras, transporte y administración para documentar cómo se trabaja realmente.'],
      ['Mapa de procesos', 'Quién hace qué, en qué orden y con qué información. Ahí aparecen los reprocesos y las esperas.'],
      ['Prioridades', 'Los hallazgos ordenados por impacto y esfuerzo, para empezar por lo que más mueve el resultado.'],
    ],
    modes: ['Levantamiento de diagnóstico'],
  },
  {
    slug: 'optimizacion-de-almacenes', photo: ['operador', 'Operador de almacén con chaleco junto a una tarima con cajas, frente a los racks', '72% 50%', 857, 598], shot: 'montacargas',
    title: 'Optimización de almacenes',
    line: 'Cada producto en su lugar, y menos recorridos para llegar a él.',
    intro: 'Un almacén lleno no siempre es un almacén que funciona. Revisamos acomodo, recorridos y niveles de inventario para que recibir, guardar y surtir tome menos tiempo y menos espacio.',
    signs: ['Falta espacio, pero hay producto que lleva meses sin moverse.', 'Surtir un pedido depende de que alguien recuerde dónde está cada cosa.', 'El inventario del sistema y el físico no coinciden.'],
    work: [
      ['Análisis de inventarios', 'Clasificación ABC, detección de producto obsoleto y sobreinventario, y nivel de seguridad por artículo.'],
      ['Distribución del espacio', 'Ubicaciones, pasillos y zonas de recibo y embarque pensados según la rotación de cada producto.'],
      ['Reglas de salida', 'FIFO, FEFO o LIFO según lo que vendes, con una forma sencilla de cumplirlas en piso.'],
    ],
    modes: ['Análisis de inventarios y reducción de costos', 'Optimización de almacenes y procesos'],
  },
  {
    slug: 'planeacion-supply-chain', photo: ['contenedores', 'Contenedores azules alineados en un patio', '50% 50%', 860, 611], shot: 'puerto',
    title: 'Planeación y control de supply chain',
    line: 'Compras, inventario y demanda trabajando con el mismo plan.',
    intro: 'Cuando compras, ventas y almacén planean por separado, el resultado es faltante de unas cosas y exceso de otras. Conectamos la cadena para comprar lo necesario, en el momento necesario.',
    signs: ['Hay compras urgentes casi todas las semanas.', 'Se quedan pedidos sin surtir mientras sobra otro producto.', 'Nadie puede decir con certeza cuánto se va a necesitar el próximo mes.'],
    work: [
      ['Plan de demanda y abasto', 'Un calendario de compras basado en consumo, tiempos de entrega y riesgo de suministro.'],
      ['Indicadores', 'Pocos KPI, bien definidos, con responsable y frecuencia de revisión.'],
      ['Control externo', 'Si no cuentas con un área de planeación, podemos llevar los indicadores y la planeación operativa contigo.'],
    ],
    modes: ['Servicio externo de indicadores y planeación operativa', 'Seguimiento en automatización de procesos de SCM'],
  },
  {
    slug: 'transporte-y-distribucion', photo: ['camion', 'Tráiler con la marca Almodóvar Consultores en carretera', '62% 50%', 1447, 1087], shot: 'ruta',
    title: 'Transporte y distribución',
    line: 'Entregas a tiempo, con unidades que salen bien aprovechadas.',
    intro: 'El transporte suele ser de los gastos más visibles y de los menos medidos. Revisamos rutas, ocupación y tiempos de entrega para que cada viaje tenga sentido.',
    signs: ['Las unidades salen a media capacidad.', 'Tus clientes llaman para preguntar dónde viene su pedido.', 'El gasto en fletes sube y no está claro por qué.'],
    work: [
      ['Rutas y frecuencias', 'Agrupación de entregas y calendarios de salida según volumen y ubicación de tus clientes.'],
      ['Aprovechamiento', 'Medición de utilización de cada unidad y consolidación de carga.'],
      ['Nivel de servicio', 'On Time Delivery y Fill Rate como medida común entre almacén, transporte y ventas.'],
    ],
    modes: ['Levantamiento de diagnóstico', 'Análisis de inventarios y reducción de costos'],
  },
  {
    slug: 'estandarizacion-y-mejora-continua', photo: ['surtido', 'Persona con casco acomoda una caja en un rack de almacén', '30% 50%', 1600, 900], shot: 'banda',
    title: 'Estandarización y mejora continua',
    line: 'Que el trabajo salga igual de bien sin importar quién esté en turno.',
    intro: 'Documentamos la mejor forma conocida de hacer cada tarea, la probamos con tu equipo y dejamos un método para seguir mejorándola. Con principios Lean y sin burocracia.',
    signs: ['Si falta una persona clave, el proceso se detiene.', 'Los mismos errores se repiten.', 'Existen procedimientos, pero nadie los consulta.'],
    work: [
      ['Procedimientos claros', 'Documentos cortos y visuales, escritos con quienes hacen el trabajo.'],
      ['Eliminación de mudas', 'Esperas, movimientos y reprocesos que cuestan y que tu cliente no paga.'],
      ['Seguimiento', 'Revisiones periódicas con indicadores para que la mejora se sostenga.'],
    ],
    modes: ['Estandarización y control', 'Seguimiento en automatización de procesos de SCM'],
  },
  {
    slug: 'desarrollo-organizacional-y-capacitacion', photo: ['pizarra', 'Revisión de un plan de trabajo frente a un pizarrón', '50% 45%', 931, 1396], shot: 'almacen',
    title: 'Desarrollo organizacional y capacitación',
    line: 'Un equipo que entiende el proceso y puede sostenerlo.',
    intro: 'Ningún cambio dura si la gente no lo hace suyo. Definimos responsabilidades y capacitamos a tu equipo con ejemplos de su propia operación.',
    signs: ['No está claro quién decide qué.', 'La capacitación consiste en ver a alguien más hacerlo.', 'Las mejoras duran unas semanas y se vuelve a lo de antes.'],
    work: [
      ['Roles y responsabilidades', 'Quién responde por cada proceso e indicador, por escrito.'],
      ['Capacitación en piso', 'Inventarios, almacén, indicadores y mejora continua, con casos reales de tu empresa.'],
      ['Acompañamiento', 'Trabajo con mandos medios para que den seguimiento por su cuenta.'],
    ],
    modes: ['Estandarización y control'],
  },
];

export const MODES = [
  ['Levantamiento de diagnóstico', 'Punto de partida: una lectura completa de tu operación con prioridades claras.'],
  ['Análisis de inventarios y reducción de costos', 'Qué tienes, qué te sobra y qué te está costando mantener.'],
  ['Servicio externo de indicadores y planeación operativa', 'Llevamos tus KPI y tu planeación como si fuéramos parte del equipo.'],
  ['Optimización de almacenes y procesos', 'Rediseño de acomodo, recorridos y flujo de trabajo.'],
  ['Estandarización y control', 'Procedimientos, responsables y puntos de control.'],
  ['Seguimiento en automatización de procesos de SCM', 'Acompañamiento mientras adoptas herramientas que quitan trabajo manual.'],
];
