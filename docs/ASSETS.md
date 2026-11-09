# BookNest artwork

Изображения созданы встроенным **imagegen** для проекта 07.11.2026. Референс пользователя использован как визуальный ориентир интерфейса без копирования логотипа и исходного кода. Мастера и студия вымышлены.

| Файл приложения | Оригинал | Размер WebP |
| --- | --- | ---: |
| `public/images/studio.webp` | `docs/artwork/studio.png` | 181 946 байт |
| `public/images/masters.webp` | `docs/artwork/masters.png` | 167 484 байта |

CSS выбирает нужную из трёх панелей портретов. WebP перекодирован через Canvas в локальном Edge с качеством 0,88, без изменения композиции. PNG сохранены. Команда: `node scripts/optimize-assets.mjs`.

## Финальный промпт интерьера

Use case: photorealistic-natural. Create a website hero photograph, wide landscape 1536x1024: an elegant contemporary barbershop interior, black leather barber chair on the right, warm brass fixtures, round mirror with warm gold rim light, subtle dark green plants, dark charcoal walls, beautifully lit amber practical lights, cinematic professional interior photography. Left third very dark clean negative space for website heading overlay. No people, no text, no logos, no watermark. Save asset for BookNest project if supported.

## Финальный промпт портретов

Use case: photorealistic-natural. Asset: three fictional barber staff portrait photographs arranged in exactly three equal width vertical panels in ONE wide 1536x1024 photograph contact sheet, no gaps. Each panel a different man aged 28-38, waist up, looking warmly and confidently at camera, wearing black barber work clothes, contemporary dark barbershop background, warm amber natural light. Left: dark short hair and neat beard. Center: brown slicked back hair, full beard and black apron. Right: short blond hair and light stubble, black t-shirt. Subjects centered in their respective thirds with full head visible and space above head. Editorial portrait photography, realistic skin. Absolutely no text, no logos, no borders. These are fictional people for a demo app.

## Остальные материалы

- Логотип bn, favicon и SVG-иконки реализованы самостоятельно.
- Шрифты системные: Segoe UI/Arial и Georgia/Times New Roman, без CDN.
- `docs/screenshots` — реальные снимки приложения, созданные Playwright.
- CLI/API для генерации не использовались, API-ключ не нужен.
