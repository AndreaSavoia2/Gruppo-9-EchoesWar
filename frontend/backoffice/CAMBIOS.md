# Cambios respecto a la versión anterior

1. **Costo de la carta: 1–10** (antes 0–127). El database tiene `chk_cards_play_cost BETWEEN 1 AND 10`; con 0 o >10 el server daba 500.
2. **Sesión sin contraseña guardada.** Antes se guardaba la contraseña en `sessionStorage` para rehacer el login. Ahora se renueva con el cookie de refresh + CSRF (`GET /auth/csrf` → `POST /auth/refresh`).
3. **Login con `credentials: 'include'`** para que el navegador guarde el cookie de refresh (antes no se guardaba).
4. **Verificación de rol admin** tras el login (`GET /auth/me` → `role === ROLE_ADMIN`). Un usuario normal ve "no tiene permisos" en vez de entrar y fallar después.
5. **Logout real** en el servidor (`POST /auth/logout`).
6. **Descripciones vacías se envían como `null`** (son opcionales en el backend).
7. Mensajes de login distintos para 401 (credenciales) y 403 (no admin).
8. Capturas desktop y mobile en `screenshots/`.
