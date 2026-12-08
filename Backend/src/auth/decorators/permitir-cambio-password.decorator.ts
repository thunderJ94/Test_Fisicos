import { SetMetadata } from '@nestjs/common';

export const PERMITIR_CAMBIO_PASSWORD_KEY = 'permitirCambioPassword';

/**
 * Marca endpoints que SÍ puede usar una cuenta con `debeCambiarPassword = true`
 * (ver sesión, cerrar sesión y cambiar la contraseña). El resto responde 403 hasta que la cambie.
 */
export const PermitirCambioPassword = () => SetMetadata(PERMITIR_CAMBIO_PASSWORD_KEY, true);
