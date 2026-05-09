// ═════════════════════════════════════════════════════════
// CONFIGURACIÓN Y HELPERS DE SUPABASE
// ═════════════════════════════════════════════════════════

const SUPABASE_URL = 'https://ktunillaqymhehshyidh.supabase.co';
const SUPABASE_KEY = 'sb_publishable_8zzDltWOt8U05Qwpxv0oRA_inrCwjkB';

// ═════════════════════════════════════════════════════════
// FUNCIONES HELPER DE SUPABASE
// ═════════════════════════════════════════════════════════

/**
 * Función genérica para SELECT
 * @param {string} tabla - Nombre de la tabla
 * @param {object} opciones - { select, eq, order, limit }
 */
async function supabaseSelect(tabla, opciones = {}) {
  try {
    const { select = '*', eq = {}, order = null, limit = null } = opciones;
    
    let url = `${SUPABASE_URL}/rest/v1/${tabla}?select=${select}`;
    
    // Agregar filtros de igualdad
    Object.entries(eq).forEach(([campo, valor]) => {
      url += `&${campo}=eq.${encodeURIComponent(valor)}`;
    });
    
    // Agregar ordenamiento
    if (order) {
      url += `&order=${order.campo}.${order.direccion || 'asc'}`;
    }
    
    // Agregar límite
    if (limit) {
      url += `&limit=${limit}`;
    }
    
    const respuesta = await fetch(url, {
      method: 'GET',
      headers: {
        'apikey': SUPABASE_KEY,
        'Authorization': `Bearer ${SUPABASE_KEY}`,
        'Content-Type': 'application/json'
      }
    });
    
    if (!respuesta.ok) {
      throw new Error(`Error SELECT: ${respuesta.status} ${respuesta.statusText}`);
    }
    
    return await respuesta.json();
  } catch (error) {
    console.error(`Error en supabaseSelect(${tabla}):`, error);
    throw error;
  }
}

/**
 * Función para INSERT
 * @param {string} tabla - Nombre de la tabla
 * @param {object} datos - Datos a insertar
 */
async function supabaseInsert(tabla, datos) {
  try {
    const respuesta = await fetch(`${SUPABASE_URL}/rest/v1/${tabla}`, {
      method: 'POST',
      headers: {
        'apikey': SUPABASE_KEY,
        'Authorization': `Bearer ${SUPABASE_KEY}`,
        'Content-Type': 'application/json',
        'Prefer': 'return=representation'
      },
      body: JSON.stringify(datos)
    });
    
    if (!respuesta.ok) {
      const error = await respuesta.json();
      throw new Error(`Error INSERT: ${error.message}`);
    }
    
    return await respuesta.json();
  } catch (error) {
    console.error(`Error en supabaseInsert(${tabla}):`, error);
    throw error;
  }
}

/**
 * Función para UPDATE
 * @param {string} tabla - Nombre de la tabla
 * @param {number} id - ID del registro
 * @param {object} datos - Datos a actualizar
 */
async function supabaseUpdate(tabla, id, datos) {
  try {
    const respuesta = await fetch(`${SUPABASE_URL}/rest/v1/${tabla}?id=eq.${id}`, {
      method: 'PATCH',
      headers: {
        'apikey': SUPABASE_KEY,
        'Authorization': `Bearer ${SUPABASE_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(datos)
    });
    
    if (!respuesta.ok) {
      throw new Error(`Error UPDATE: ${respuesta.status}`);
    }
    
    return await respuesta.json();
  } catch (error) {
    console.error(`Error en supabaseUpdate(${tabla}):`, error);
    throw error;
  }
}

/**
 * Función para DELETE
 * @param {string} tabla - Nombre de la tabla
 * @param {number} id - ID del registro
 */
async function supabaseDelete(tabla, id) {
  try {
    const respuesta = await fetch(`${SUPABASE_URL}/rest/v1/${tabla}?id=eq.${id}`, {
      method: 'DELETE',
      headers: {
        'apikey': SUPABASE_KEY,
        'Authorization': `Bearer ${SUPABASE_KEY}`
      }
    });
    
    if (!respuesta.ok) {
      throw new Error(`Error DELETE: ${respuesta.status}`);
    }
    
    return true;
  } catch (error) {
    console.error(`Error en supabaseDelete(${tabla}):`, error);
    throw error;
  }
}

// ═════════════════════════════════════════════════════════
// FUNCIONES ESPECÍFICAS DE NEGOCIO
// ═════════════════════════════════════════════════════════

/**
 * Buscar usuario por nombre de usuario y contraseña
 */
async function buscarUsuarioPorCredenciales(usuario, contrasena) {
  try {
    const resultados = await supabaseSelect('usuarios', {
      eq: {
        usuario: usuario,
        contrasena: contrasena,
        activo: true
      }
    });
    
    return resultados.length > 0 ? resultados[0] : null;
  } catch (error) {
    console.error('Error al buscar usuario:', error);
    throw error;
  }
}

/**
 * Verificar si el usuario existe
 */
async function usuarioExiste(usuario) {
  try {
    const resultados = await supabaseSelect('usuarios', {
      eq: { usuario: usuario }
    });
    return resultados.length > 0;
  } catch (error) {
    console.error('Error al verificar usuario:', error);
    return false;
  }
}

/**
 * Verificar si el email existe
 */
async function emailExiste(correo) {
  try {
    const resultados = await supabaseSelect('usuarios', {
      eq: { correo: correo }
    });
    return resultados.length > 0;
  } catch (error) {
    console.error('Error al verificar email:', error);
    return false;
  }
}

/**
 * Crear nuevo usuario
 */
async function crearUsuario(datos) {
  try {
    // Validar que no exista el usuario
    if (await usuarioExiste(datos.usuario)) {
      throw new Error('El usuario ya existe');
    }
    if (await emailExiste(datos.correo)) {
      throw new Error('El email ya está registrado');
    }
    
    // Insertar usuario
    const nuevoUsuario = await supabaseInsert('usuarios', {
      usuario: datos.usuario,
      nombre: datos.nombre,
      correo: datos.correo,
      contrasena: datos.contrasena, // ⚠️ TODO: Hacer hash de contraseña
      rol: datos.rol || 'usuario'
    });
    
    return nuevoUsuario[0] || nuevoUsuario;
  } catch (error) {
    console.error('Error al crear usuario:', error);
    throw error;
  }
}

/**
 * Registrar log de actividad
 */
async function registrarLog(usuario_id, tipo, evento, descripcion = '', tabla_afectada = null, registro_id = null) {
  try {
    // Solo registrar, no bloquear si falla
    await supabaseInsert('logs', {
      usuario_id: usuario_id,
      tipo: tipo,
      evento: evento,
      descripcion: descripcion,
      tabla_afectada: tabla_afectada,
      registro_id: registro_id,
      ip_address: await obtenerIP(),
      user_agent: navigator.userAgent
    }).catch(e => console.warn('No se registró el log:', e));
  } catch (error) {
    console.warn('Error registrando log:', error);
  }
}

/**
 * Obtener IP del usuario (aproximado)
 */
async function obtenerIP() {
  try {
    const res = await fetch('https://api.ipify.org?format=json');
    const data = await res.json();
    return data.ip;
  } catch {
    return 'desconocida';
  }
}

/**
 * Obtener todos los usuarios (solo admin)
 */
async function obtenerUsuarios() {
  try {
    const usuarios = await supabaseSelect('usuarios', {
      select: 'id,usuario,nombre,correo,rol,activo,ultimo_login,created_at'
    });
    return usuarios;
  } catch (error) {
    console.error('Error al obtener usuarios:', error);
    return [];
  }
}

/**
 * Obtener todos los productos
 */
async function obtenerProductos() {
  try {
    const productos = await supabaseSelect('productos', {
      order: { campo: 'nombre', direccion: 'asc' }
    });
    return productos;
  } catch (error) {
    console.error('Error al obtener productos:', error);
    return [];
  }
}

/**
 * Obtener todas las categorías
 */
async function obtenerCategorias() {
  try {
    const categorias = await supabaseSelect('categorias', {
      order: { campo: 'nombre', direccion: 'asc' }
    });
    return categorias;
  } catch (error) {
    console.error('Error al obtener categorías:', error);
    return [];
  }
}

/**
 * Obtener logs de actividad con opciones
 */
async function obtenerLogs(opciones = {}) {
  try {
    const { tipo = null, usuario_id = null, limite = 100 } = opciones;
    let url = `${SUPABASE_URL}/rest/v1/logs?order=created_at.desc&limit=${limite}`;
    
    if (tipo) url += `&tipo=eq.${tipo}`;
    if (usuario_id) url += `&usuario_id=eq.${usuario_id}`;
    
    const respuesta = await fetch(url, {
      headers: {
        'apikey': SUPABASE_KEY,
        'Authorization': `Bearer ${SUPABASE_KEY}`
      }
    });
    
    if (!respuesta.ok) throw new Error('Error al obtener logs');
    return await respuesta.json();
  } catch (error) {
    console.error('Error en obtenerLogs:', error);
    return [];
  }
}

// ═════════════════════════════════════════════════════════
// EXPORTAR (si usas módulos)
// ═════════════════════════════════════════════════════════
// Para usar en otros archivos: import { supabaseSelect, buscarUsuarioPorCredenciales } from './supabase-config.js'
