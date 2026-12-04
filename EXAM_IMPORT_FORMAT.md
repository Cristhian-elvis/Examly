# Formato para importar un examen

Entrega un archivo JSON con esta estructura. No incluyas campos `id`: SQLite los genera automáticamente.

```json
{
  "certification": {
    "provider": "Microsoft",
    "code": "AI-103",
    "version": "2026"
  },
  "source": {
    "type": "external",
    "name": "Simulacro propio - diciembre 2026"
  },
  "exam": {
    "title": "Simulacro 2 - IA generativa",
    "description": "Preguntas originales de práctica sobre Foundry y agentes."
  },
  "questions": [
    {
      "prompt": "Tienes una aplicación que necesita recuperar documentos antes de responder. ¿Qué patrón debes implementar?",
      "type": "single_choice",
      "difficulty": "intermediate",
      "explanation": "RAG recupera información relevante y la proporciona al modelo como contexto.",
      "status": "published",
      "topics": [
        {
          "name": "Implement generative AI and agentic solutions"
        }
      ],
      "answers": [
        {
          "text": "Retrieval-augmented generation (RAG)",
          "isCorrect": true,
          "order": 1
        },
        {
          "text": "Aumentar la temperatura del modelo",
          "isCorrect": false,
          "order": 2
        }
      ]
    }
  ]
}
```

## Campos generados o resueltos por el sistema

No deben aparecer en el JSON:

- `Certification.id`, `Source.id`, `Exam.id`, `Question.id`, `Answer.id` y `Topic.id`: son autogenerados.
- `certificationId`, `sourceId`, `examId`, `questionId` y `topicId`: el importador los resuelve a partir de los datos del archivo.
- `updatedAt`: se actualiza automáticamente.
- `QuestionTopic`: se crea al relacionar cada pregunta con `topics`.

## Reglas de validación

- La certificación indicada por `provider`, `code` y `version` debe existir.
- Cada `topics[].name` debe existir en esa certificación y debe coincidir exactamente.
- `source.type`, `source.name`, `exam.title`, `exam.description`, `prompt`, `type`, `difficulty`, `explanation`, `status`, `text`, `isCorrect` y `order` usan los mismos nombres que sus campos en la base de datos.
- `type` debe ser `single_choice` o `multiple_choice`.
- Una pregunta debe tener al menos dos `answers` y por lo menos una con `isCorrect: true`.
- `order` empieza en `1` y no se repite dentro de la misma pregunta.
- La explicación es obligatoria para que pueda mostrarse al revisar un intento.
- Para la primera versión, cada pregunta debe tener un solo elemento en `topics`.
