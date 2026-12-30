export type EstadoCuenta = "pendiente" | "aprobada" | "rechazada";

// Declarado al registrarse: en qué se especializa el negocio, o si ofrece
// de todo (spa_completo). Informativo — no restringe qué categorías de
// servicio puede cargar después.
export type TipoNegocio =
  | "cabello"
  | "pestañas"
  | "uñas"
  | "costura"
  | "barberia"
  | "postres"
  | "odontologia"
  | "spa_completo";

export interface Negocio {
  id: string;
  nombre_negocio: string;
  nombre_completo: string;
  telefono: string | null;
  horario_atencion: HorarioAtencion;
  biografia: string | null;
  color_marca: string | null;
  slug_publico: string | null;
  url_avatar: string | null;
  politica_cancelacion: string | null;
  url_instagram: string | null;
  url_tiktok: string | null;
  url_facebook: string | null;
  yape_numero: string | null;
  plin_numero: string | null;
  titular_pago: string | null;
  instrucciones_efectivo: string | null;
  tipo_negocio: TipoNegocio;
}

export interface SesionNegocio {
  estado_cuenta: EstadoCuenta;
  es_admin: boolean;
  nombre_negocio: string;
  tipo_negocio: TipoNegocio;
  color_marca: string | null;
  creado_en: string;
  activacion_completa: boolean;
}

export interface CuentaAdmin {
  id: string;
  usuario: string;
  nombre_negocio: string;
  nombre_completo: string;
  telefono: string | null;
  estado_cuenta: EstadoCuenta;
  creado_en: string;
  activacion_completa: boolean;
}

export interface ProgramaLealtad {
  lealtad_activo: boolean;
  lealtad_visitas_objetivo: number | null;
  lealtad_premio_descripcion: string | null;
}

export type CategoriaServicio =
  | "cabello"
  | "pestañas"
  | "uñas"
  | "costura"
  | "barberia"
  | "postres"
  | "odontologia"
  | "otro";

export interface Personal {
  id: string;
  nombre: string;
  categoria: CategoriaServicio;
  url_foto: string | null;
  activo: boolean;
}

export interface Servicio {
  id: string;
  nombre: string;
  descripcion: string | null;
  precio: number;
  precio_desde?: boolean;
  duracion_minutos: number;
  monto_seña: number;
  categoria: CategoriaServicio;
  id_empleado: string | null;
  ids_empleados: string[];
  url_foto: string | null;
  dias_para_retoque: number | null;
  es_por_encargo: boolean;
}

export interface ServicioAdmin extends Servicio {
  activo: boolean;
}

export type EstadoCita =
  | "pendiente_seña"
  | "confirmada"
  | "completada"
  | "cancelada"
  | "no_asistio";

export type MetodoPago = "yape" | "plin" | "efectivo";

export interface BloqueoAgenda {
  id: string;
  fecha_hora_inicio: string;
  fecha_hora_fin: string;
  motivo: string | null;
  id_empleado: string | null;
}

export interface RangoOcupado {
  inicio: string;
  fin: string;
}

export interface HorarioAtencionDia {
  desde: string;
  hasta: string;
}

export type HorarioAtencion = (HorarioAtencionDia | null)[];

export interface CitaAgenda {
  id: string;
  fecha_hora_inicio: string;
  estado_cita: EstadoCita;
  monto_total: number;
  monto_seña_pagado: number;
  monto_restante: number;
  id_empleado: string | null;
  metodo_pago: MetodoPago | null;
  notas_clienta: string | null;
  cargo_extra_monto: number | null;
  cargo_extra_descripcion: string | null;
  id_grupo_reserva: string | null;
  clientas: { nombre_completo: string; telefono: string | null } | null;
  servicios: { nombre: string } | null;
  personal: { nombre: string } | null;
}

export interface ClientaAdmin {
  id: string;
  nombre_completo: string;
  telefono: string | null;
  email: string | null;
  alergias: string | null;
  notas_internas: string | null;
  valor_vida_cliente: number;
  visitas_completadas: number;
  premios_canjeados: number;
}

export interface CitaHistorial {
  id: string;
  fecha_hora_inicio: string;
  estado_cita: EstadoCita;
  monto_total: number;
  servicios: { nombre: string; dias_para_retoque: number | null } | null;
}

export interface CitaReporte {
  monto_total: number;
  fecha_hora_inicio: string;
  id_empleado: string | null;
  servicios: { nombre: string } | null;
  personal: { nombre: string } | null;
}

export interface ResenaAdmin {
  id: string;
  nombre_clienta: string;
  calificacion: number;
  comentario: string;
  visible: boolean;
}

export interface ResenaPublica {
  id: string;
  nombre_clienta: string;
  calificacion: number;
  comentario: string;
}

export interface InsumoInventario {
  id: string;
  nombre_insumo: string;
  categoria: string | null;
  cantidad_actual: number;
  unidad_medida: string;
  cantidad_minima_alerta: number;
  costo_unitario: number | null;
}

export interface NotaVisita {
  id: string;
  id_cita: string;
  formula_color: string | null;
  notas: string | null;
  rutas_fotos: string[];
}

export interface FotoFirmada {
  ruta: string;
  url: string;
}

export interface ReciboDatos {
  id: string;
  fecha_hora_inicio: string;
  monto_total: number;
  monto_seña_pagado: number;
  metodo_pago: MetodoPago | null;
  cargo_extra_monto: number | null;
  cargo_extra_descripcion: string | null;
  id_grupo_reserva: string | null;
  clientas: { nombre_completo: string; telefono: string | null } | null;
  servicios: { nombre: string } | null;
  usuarios_negocios: { nombre_negocio: string; telefono: string | null } | null;
}

export interface FotoGaleria {
  id: string;
  ruta_archivo: string;
  orden: number;
}

export interface FotoGaleriaAdmin extends FotoGaleria {
  url: string;
}

export type TipoDescuento = "porcentaje" | "monto_fijo";

export interface PromocionAdmin {
  id: string;
  codigo: string;
  descripcion: string | null;
  tipo_descuento: TipoDescuento;
  valor_descuento: number;
  fecha_inicio: string;
  fecha_expiracion: string | null;
  usos_maximos: number | null;
  usos_actuales: number;
  activo: boolean;
}

// Cola de espera para walk-ins de barbería — no es una cita con horario,
// es una fila en vivo. Ver CLAUDE.md.
export type EstadoTurnoFila = "esperando" | "atendiendo" | "atendido" | "cancelado";

export interface TurnoFila {
  id: string;
  id_negocio: string;
  nombre_cliente: string;
  telefono: string | null;
  estado: EstadoTurnoFila;
  creado_en: string;
}

export type EstadoCotizacion = "pendiente" | "cotizada" | "agendada" | "rechazada";

export type LargoUnas = "natural" | "cortas" | "medianas" | "largas" | "xl";

export interface CotizacionDiseno {
  id: string;
  id_negocio: string;
  nombre_clienta: string;
  telefono_clienta: string;
  url_foto_referencia: string;
  ruta_archivo: string | null;
  largo_unas: string | null;
  tecnica_sugerida: string | null;
  detalles_diseno: string | null;
  fecha_deseada: string | null;
  estado: EstadoCotizacion;
  precio_estimado: number | null;
  duracion_estimada_minutos: number | null;
  monto_seña_sugerido: number | null;
  notas_negocio: string | null;
  respondido_en: string | null;
  creado_en: string;
  actualizado_en: string;
}

