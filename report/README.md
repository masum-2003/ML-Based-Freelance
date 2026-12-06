# SDP Report: CreativeHut

LaTeX source of the SDP report, written in the department's **SDP Report Format V3.0**.
The compiled report is `SDP_Report_CreativeHut.pdf`.

## Fill in before submitting

| Where | What |
|---|---|
| `cover_page.tex`, `Declaration.tex`, `Approval.tex` | Group member names and IDs |
| `Declaration.tex` | Signatures (blank lines are left for them) |
| `Approval.tex` | Internal and external member names and designations |
| `Acknowledgement.tex` | Supervisor name and designation |
| `cover_page.tex` | Submission month (currently December 2026) |
| `chapter5.tex` / `image/results/gantt.png` | The Gantt chart shows a planned 24-week schedule; adjust it to your real dates if needed |

## Compile

On Overleaf: upload this folder, set the compiler to pdfLaTeX, and the bibliography tool to Biber.

Locally:

```
pdflatex main.tex
biber main
pdflatex main.tex
pdflatex main.tex
```

## Changes from the template

- `\usepackage{apacite}` is removed: it cannot be loaded together with `biblatex` (the template itself fails with "Incompatible package 'apacite'").
- `tikz`, `float` and `caption` are added for the diagrams.
- Layout matched to the department's sample capstone report: 11pt font, single spacing, 2.5 cm margins, standard heading sizes, and chapters that start directly with a numbered heading ("1 Introduction") instead of a separate "Chapter 1" title.
- `chapter5.tex` was in the template but not included in `main.tex`; it is included now.
- Following the instructions in `main.tex`: internal and external members are added to the Approval page, the approval is written in the third person, and every chapter ends with a Summary.
