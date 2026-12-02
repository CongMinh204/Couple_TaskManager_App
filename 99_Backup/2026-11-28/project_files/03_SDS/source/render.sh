#!/bin/bash
# Generate and render all diagrams, then build the docx.
set -e
cd "$(dirname "$0")"
D=../out/diagrams
python3 gen_flows.py $D && python3 gen_static.py $D
java -DPLANTUML_LIMIT_SIZE=12000 -jar ../tools/plantuml.jar -tpng $D/*.puml
python3 build_docx.py
