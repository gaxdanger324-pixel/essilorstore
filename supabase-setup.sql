-- ═════════════════════════════════════════════════════════
-- SCRIPT DE CONFIGURACIÓN INICIAL SUPABASE - ESSILORSTORE
-- ═════════════════════════════════════════════════════════
-- Copia y ejecuta este script en la consola SQL de Supabase

-- 1. TABLA DE USUARIOS
CREATE TABLE IF NOT EXISTS usuarios (
  id BIGSERIAL PRIMARY KEY,
  usuario VARCHAR(50) NOT NULL UNIQUE,
  nombre VARCHAR(100) NOT NULL,
  correo VARCHAR(100) NOT NULL UNIQUE,
  contrasena VARCHAR(255) NOT NULL,
  rol VARCHAR(20) DEFAULT 'usuario' CHECK (rol IN ('admin', 'usuario')),
  activo BOOLEAN DEFAULT true,
  ultimo_login TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. TABLA DE CATEGORÍAS
CREATE TABLE IF NOT EXISTS categorias (
  id BIGSERIAL PRIMARY KEY,
  nombre VARCHAR(100) NOT NULL UNIQUE,
  descripcion TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. TABLA DE PRODUCTOS
CREATE TABLE IF NOT EXISTS productos (
  id BIGSERIAL PRIMARY KEY,
  nombre VARCHAR(150) NOT NULL,
  sku VARCHAR(100) NOT NULL UNIQUE,
  categoria_id BIGINT REFERENCES categorias(id),
  precio DECIMAL(10, 2) NOT NULL,
  stock BIGINT DEFAULT 0,
  descripcion TEXT,
  proveedor VARCHAR(100),
  codigo_barras VARCHAR(100),
  activo BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. TABLA DE MOVIMIENTOS DE INVENTARIO
CREATE TABLE IF NOT EXISTS movimientos (
  id BIGSERIAL PRIMARY KEY,
  producto_id BIGINT NOT NULL REFERENCES productos(id),
  usuario_id BIGINT NOT NULL REFERENCES usuarios(id),
  tipo VARCHAR(20) NOT NULL CHECK (tipo IN ('entrada', 'salida', 'ajuste', 'devolucion')),
  cantidad BIGINT NOT NULL,
  motivo VARCHAR(200),
  referencia VARCHAR(100),
  stock_anterior BIGINT,
  stock_nuevo BIGINT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 5. TABLA DE COSTOS
CREATE TABLE IF NOT EXISTS costos (
  id BIGSERIAL PRIMARY KEY,
  producto_id BIGINT NOT NULL REFERENCES productos(id),
  costo DECIMAL(10, 2) NOT NULL,
  margen_ganancia DECIMAL(5, 2),
  usuario_id BIGINT REFERENCES usuarios(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 6. TABLA DE LOGS DE ACTIVIDAD
CREATE TABLE IF NOT EXISTS logs (
  id BIGSERIAL PRIMARY KEY,
  usuario_id BIGINT REFERENCES usuarios(id),
  tipo VARCHAR(50) NOT NULL,
  evento VARCHAR(200) NOT NULL,
  descripcion TEXT,
  tabla_afectada VARCHAR(100),
  registro_id BIGINT,
  ip_address VARCHAR(45),
  user_agent TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 7. TABLA DE BACKUPS
CREATE TABLE IF NOT EXISTS backups (
  id BIGSERIAL PRIMARY KEY,
  usuario_id BIGINT REFERENCES usuarios(id),
  nombre VARCHAR(150) NOT NULL,
  tipo VARCHAR(20) CHECK (tipo IN ('manual', 'automatico')),
  tamanio_kb BIGINT,
  cantidad_usuarios BIGINT,
  cantidad_productos BIGINT,
  cantidad_movimientos BIGINT,
  cantidad_logs BIGINT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ÍNDICES PARA MEJORAR RENDIMIENTO
CREATE INDEX idx_usuarios_usuario ON usuarios(usuario);
CREATE INDEX idx_usuarios_correo ON usuarios(correo);
CREATE INDEX idx_usuarios_rol ON usuarios(rol);
CREATE INDEX idx_productos_sku ON productos(sku);
CREATE INDEX idx_productos_categoria_id ON productos(categoria_id);
CREATE INDEX idx_movimientos_producto_id ON movimientos(producto_id);
CREATE INDEX idx_movimientos_usuario_id ON movimientos(usuario_id);
CREATE INDEX idx_movimientos_created_at ON movimientos(created_at);
CREATE INDEX idx_costos_producto_id ON costos(producto_id);
CREATE INDEX idx_logs_usuario_id ON logs(usuario_id);
CREATE INDEX idx_logs_tipo ON logs(tipo);
CREATE INDEX idx_logs_created_at ON logs(created_at);

-- POLÍTICAS DE SEGURIDAD (RLS)
ALTER TABLE usuarios ENABLE ROW LEVEL SECURITY;
ALTER TABLE categorias ENABLE ROW LEVEL SECURITY;
ALTER TABLE productos ENABLE ROW LEVEL SECURITY;
ALTER TABLE movimientos ENABLE ROW LEVEL SECURITY;
ALTER TABLE costos ENABLE ROW LEVEL SECURITY;
ALTER TABLE logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE backups ENABLE ROW LEVEL SECURITY;

-- CREAR USUARIO ADMIN DE PRUEBA (opcional)
-- Ejecuta esto solo una vez
INSERT INTO usuarios (usuario, nombre, correo, contrasena, rol)
VALUES ('admin', 'Administrador', 'admin@essilorstore.com', 'admin123', 'admin')
ON CONFLICT (usuario) DO NOTHING;

-- Información útil:
-- URL: https://ktunillaqymhehshyidh.supabase.co
-- API Key (Anon): sb_publishable_8zzDltWOt8U05Qwpxv0oRA_inrCwjkB
-- 
-- ⚠️ IMPORTANTE: En producción:
-- - Implementar hashing de contraseñas (bcrypt)
-- - Usar RLS (Row Level Security) correctamente
-- - Validar datos en el servidor
-- - Usar variables de entorno para las credenciales
