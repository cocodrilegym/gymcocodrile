# Contribuir

## Flujo de ramas

```
main      → producción (https://cocodrilegym.github.io/gymcocodrile/)
develop   → integración
feature/* → una funcionalidad
fix/*     → un arreglo
```

1. `git switch develop && git pull`
2. `git switch -c feature/nutricion-recetas`
3. Desarrolla, prueba y commitea.
4. Abre un Pull Request a `develop` (se lanza el preview automático).
5. Cuando `develop` está estable, PR `develop → main` para publicar.

## Antes de abrir un PR

```sh
bun run lint
bun run format
bun run test
bunx tsc --noEmit
bun run build
```

Todo tiene que estar en verde. El CI ejecuta exactamente esos comandos.

## Convenciones

- **TypeScript estricto**: sin `any` nuevos. Si necesitas castear por tipos
  generados desactualizados, usa `as unknown as X` con un comentario.
- **Lógica fuera de la UI**: los cálculos viven en `src/lib/*`, las pantallas solo
  pintan. Así el código sobrevive al paso a móvil.
- **Mensajes en español** para el usuario, nombres de código en inglés.
- **Commits** en imperativo: `feat: ...`, `fix: ...`, `chore: ...`, `docs: ...`.
- **Accesibilidad**: todo control interactivo debe ser un `button`/`a`, con
  etiqueta accesible y foco visible.

## Base de datos

- Las migraciones van en `supabase/migrations/<timestamp>_<nombre>.sql` y son
  **inmutables** una vez aplicadas.
- Toda tabla nueva necesita `GRANT` explícito + `ENABLE ROW LEVEL SECURITY` +
  políticas por `user_id`.
- Las funciones que usan las políticas (`are_friends`, etc.) necesitan
  `GRANT EXECUTE ... TO authenticated`.
- Los tipos de `src/integrations/supabase/types.ts` son generados: si añades una
  tabla, actualízalos (`supabase gen types typescript`) o encapsula el acceso en
  `src/lib/*`.

## Seguridad

- Nunca subir `.env`, service role keys ni claves de IA.
- Las claves `sb_publishable_*` son públicas por diseño (van al navegador).
- Las pruebas de seguridad en vivo se hacen con una cuenta temporal y borrando
  solo las filas que cree esa cuenta.

## Colaboradores

Owner del repo → **Settings → Collaborators → Add people**. Un colaborador
puede trabajar en ramas y abrir PRs; solo el owner fusiona a `main`.
