# Mellon — Markdown style preview

Um documento de referência para validar **todos os estilos** do preview.

## Headings

### Heading 3
#### Heading 4
##### Heading 5
###### Heading 6

---

## Texto inline

Parágrafo normal com **negrito**, *itálico*, ***negrito + itálico***, ~~riscado~~ (GFM) e `código inline`.

Outro parágrafo com um [link externo](https://github.com) e mais texto para ver quebra de linha e espaçamento entre blocos.

---

## Listas não ordenadas

- Item simples
- Item com **formatação** e `inline code`
- Item com parágrafo longo que deve quebrar linha de forma legível sem esmagar o bullet point no meio do texto
  - Sub-item nível 2
  - Outro sub-item
    - Sub-item nível 3

---

## Listas ordenadas

1. Primeiro passo
2. Segundo passo
3. Terceiro passo
   1. Sub-passo A
   2. Sub-passo B

---

## Task lists (GFM)

- [x] Preview com bullets funcionando
- [x] Syntax highlighting nos blocos de código
- [ ] Editor estilo Notion (futuro)
- [ ] Colaboração em tempo real (futuro)

---

## Blockquote

> Mellon é um workspace de conhecimento pessoal.
>
> Blocos aninhados e múltiplas linhas devem manter a barra lateral e o tom mais suave.

---

## Tabela

| Recurso | Status | Notas |
| --- | --- | --- |
| Auth + workspaces | Done | Multi-tenant |
| Tree UI | Done | Pastas + arquivos |
| Markdown preview | WIP | Shiki + react-markdown |
| Canvas | Done | Excalidraw lazy-loaded |

---

## Imagens

![Placeholder landscape](https://picsum.photos/seed/mellon-md/720/320)

---

## Code blocks — syntax highlighting

### TypeScript

```typescript
type FileNode = {
  id: string;
  name: string;
  type: 'md' | 'txt' | 'canvas';
};

export function isMarkdown(file: FileNode): boolean {
  return file.type === 'md';
}
```

### TSX (React)

```tsx
import { MarkdownPreview } from './MarkdownPreview';

export function EditorPane({ markdown }: { markdown: string }) {
  return <MarkdownPreview markdown={markdown} />;
}
```

### Bash

```bash
pnpm docker:dev
pnpm --filter frontend dev
curl -s http://localhost:8080/api/health | jq
```

### JSON

```json
{
  "markdown": "# Hello\n\n- item one\n- item two",
  "meta": {
    "words": 42,
    "saved": true
  }
}
```

### SQL

```sql
SELECT f.id, f.name, f.type
FROM "File" f
WHERE f."workspaceId" = $1
  AND f."deletedAt" IS NULL
ORDER BY f."sortOrder" ASC;
```

### Python

```python
def count_words(text: str) -> int:
    stripped = text.strip()
    if not stripped:
        return 0
    return len(stripped.split())

print(count_words("hello mellon"))
```

### Sem linguagem (fallback)

```
plain text block
no syntax highlighting expected
just monospace + background
```

### Diff

```diff
- const theme = 'light';
+ const theme = 'dark';
```

---

## Inline code dentro de heading

### Use `PATCH /files/:id/content` para autosave

---

## Separador final

Texto após um `hr` para checar espaçamento.

---

**Fim do mock.** Se tudo renderizou bem, o Slice 12 está coberto.
