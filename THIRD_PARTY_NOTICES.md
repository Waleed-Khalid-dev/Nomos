# Third-Party Open-Source Notices & Attributions

Nomos v1.0 is released under the **MIT License** and builds upon the following open-source libraries, frameworks, fonts, and security standards. All dependencies are used in full compliance with their respective licenses.

## Python Ecosystem (Backend, Firewall, SDK, CLI)

| Package / Standard | License | Purpose in Nomos |
| :--- | :--- | :--- |
| [FastAPI](https://fastapi.tiangolo.com/) | MIT | REST API and Server-Sent Events (SSE) streaming backend |
| [Uvicorn](https://www.uvicorn.org/) | BSD-3-Clause | ASGI server powering `nomos serve` |
| [Pydantic v2](https://docs.pydantic.dev/) | MIT | Strict schema validation for `nomos.yaml`, traces, and API contracts |
| [PyYAML](https://pyyaml.org/) | MIT | Safe YAML loading (`yaml.safe_load`) for declarative policies |
| [Typer](https://typer.tiangolo.com/) | MIT | Command-line interface (`init`, `fuzz`, `validate`, `serve`, `report`) |
| [Rich](https://github.com/Textualize/rich) | MIT | Terminal tables, summary panels, and Windows-safe CLI formatting |
| [HTTPX](https://www.python-httpx.org/) | BSD-3-Clause | Optional live HTTP clients for OpenAI-compatible and Ollama adapters |
| [Jinja2](https://jinja.palletsprojects.com/) | BSD-3-Clause | Template support utilities |
| [SQLite](https://www.sqlite.org/) | Public Domain | Embedded zero-config WAL persistence store (`nomos.db`) |
| [pytest](https://pytest.org/) | MIT | Automated acceptance and regression test suite |
| [boto3](https://github.com/boto/boto3) *(optional extra `[aws]`)* | Apache-2.0 | Optional Amazon Bedrock Converse runtime adapter |

## Frontend Ecosystem (6-View Command Center)

| Package | License | Purpose in Nomos |
| :--- | :--- | :--- |
| [React 18](https://react.dev/) | MIT | Component UI architecture |
| [TypeScript](https://www.typescriptlang.org/) | Apache-2.0 | Strict static typing across UI and API clients |
| [Vite](https://vite.dev/) | MIT | Fast build tool and static SPA bundler |
| [Tailwind CSS](https://tailwindcss.com/) | MIT | Utility styling and Phoenix light/dark semantic tokens |
| [Lucide React](https://lucide.dev/) | ISC | Crisp vector icon set |
| [Fontsource (`Outfit`, `Plus Jakarta Sans`, `JetBrains Mono`)](https://fontsource.org/) | SIL OFL 1.1 | Locally bundled offline typography (zero CDN reliance) |

## Security Taxonomies & Standards

| Standard | License / Attribution | Purpose in Nomos |
| :--- | :--- | :--- |
| [OWASP Top 10 for LLM Applications](https://owasp.org/www-project-top-10-for-large-language-model-applications/) | CC BY-SA 4.0 | Threat categorization (`LLM01`, `LLM02`, `LLM06`, `LLM07`, `LLM10`) for the 50-attack corpus |
| [OASIS SARIF 2.1.0](https://docs.oasis-open.org/sarif/sarif/v2.1.0/sarif-v2.1.0.html) | OASIS Standard | Standardized static/security finding export format for GitHub Code Scanning |
