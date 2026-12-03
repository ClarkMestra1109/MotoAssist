-- Crea la base de datos vacía. Las tablas las genera la aplicación al arrancar (Hibernate, ddl-auto=update)
-- y los datos iniciales (planes, reglas viales y cuentas de demostración) los carga la clase DatosIniciales.
--
-- Uso:  psql -U postgres -f database/crear_base.sql
CREATE DATABASE motoassist;
