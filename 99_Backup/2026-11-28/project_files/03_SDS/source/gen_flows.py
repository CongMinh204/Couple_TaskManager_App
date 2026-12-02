import re, sys, os
sys.path.insert(0, os.path.dirname(__file__))
from classes import CLASSES
from flows import FLOWS, FEATURES

OUT = sys.argv[1] if len(sys.argv) > 1 else "/tmp/claude-0/sdd/out/diagrams"
os.makedirs(OUT, exist_ok=True)

SEQ_HEAD = """@startuml
!pragma teoz false
skinparam dpi 150
skinparam shadowing false
skinparam defaultFontName Arial
skinparam defaultFontSize 12
skinparam sequenceMessageAlign left
skinparam responseMessageBelowArrow true
skinparam maxMessageSize 220
skinparam sequence {
  ArrowColor #333333
  LifeLineBorderColor #888888
  ParticipantBorderColor #3B5B8C
  ParticipantBackgroundColor #EEF3FB
  ActorBorderColor #3B5B8C
  ActorBackgroundColor #EEF3FB
  BoundaryBorderColor #3B5B8C
  BoundaryBackgroundColor #EEF3FB
  ControlBorderColor #3B5B8C
  ControlBackgroundColor #EEF3FB
  EntityBorderColor #3B5B8C
  EntityBackgroundColor #EEF3FB
  GroupBorderColor #777777
  GroupBackgroundColor #F4F4F4
}
skinparam participant<<external>> {
  BackgroundColor #F5F5F5
  BorderColor #999999
}
skinparam actor<<external>> {
  BackgroundColor #F5F5F5
  BorderColor #999999
}
hide footbox
autonumber
"""

KIND_DECL = {"actor": "actor", "boundary": "boundary", "control": "control", "service": "participant",
             "entity": "entity", "ext": "participant", "extactor": "actor"}
STEREO = {"boundary": "<<boundary>>", "control": "<<control>>", "service": "<<service>>", "entity": "<<entity>>",
          "ext": "<<external>>", "extactor": "<<external>>", "actor": ""}

ARROW = re.compile(r"^\s*(\w+)\s*(-+>)\s*(\w+)\s*:\s*(.*)$")


def seq_text(flow):
    lines = [SEQ_HEAD]
    for kind, alias, label in flow["parts"]:
        lab = label or alias
        lines.append(f'{KIND_DECL[kind]} "{lab}" as {alias} {STEREO[kind]}'.rstrip())
    lines.append(flow["body"])
    lines.append("@enduml")
    return "\n".join(lines)


def used_methods(flow):
    """Return {class: [method names]} and errors."""
    used, errors = {}, []
    aliases = {a for _, a, _ in flow["parts"]}
    for ln in flow["body"].splitlines():
        m = ARROW.match(ln)
        if not m:
            continue
        src, arrow, dst, label = m.groups()
        for x in (src, dst):
            if x not in aliases:
                errors.append(f"{flow['title']}: undeclared participant {x}")
        if arrow != "->":
            continue
        mm = re.match(r"^(\w+)\(", label)
        if not mm or dst not in CLASSES:
            continue
        name = mm.group(1)
        meths = [x[1] for x in CLASSES[dst]["methods"]]
        if name not in meths:
            errors.append(f"{flow['title']}: {dst}.{name}() not in class model")
            continue
        used.setdefault(dst, [])
        if name not in used[dst]:
            used[dst].append(name)
    return used, errors


def calls(flow):
    rel = []
    for ln in flow["body"].splitlines():
        m = ARROW.match(ln)
        if m and m.group(2) == "->" and m.group(1) != m.group(3):
            a, b = m.group(1), m.group(3)
            if a in CLASSES and b in CLASSES and (a, b) not in rel:
                rel.append((a, b))
    return rel


DTO_NAMES = sorted([n for n, c in CLASSES.items() if c["kind"] == "dto"], key=len, reverse=True)


def clean(t):
    t = re.sub(r"\{[^{}]*\}", "object", t)
    return t.replace("|", "\\|") if False else t


def alias(n):
    return re.sub(r"\W", "", n)


def params_sig(p):
    if not p.strip():
        return ""
    out = []
    for part in p.split(";"):
        nm = part.split("=")[0].strip()
        out.append(nm)
    return ", ".join(out)


def class_block(name, methods_filter=None, show_attrs=True):
    c = CLASSES[name]
    st = {"view": "boundary", "controller": "control", "service": "service", "entity": "entity", "dto": "DTO"}[c["kind"]]
    lines = [f'class "{name}" as {alias(name)} <<{st}>> {{']
    if show_attrs:
        for v, n, t, _ in c["attrs"]:
            lines.append(f"  {v}{n}: {clean(t)}")
    for v, n, p, r, _ in c["methods"]:
        if methods_filter is not None and n not in methods_filter:
            continue
        lines.append(f"  {v}{n}({clean(params_sig(p))}): {clean(r)}")
    lines.append("}")
    return "\n".join(lines)


CLS_HEAD = """@startuml
skinparam dpi 150
skinparam shadowing false
skinparam defaultFontName Arial
skinparam defaultFontSize 11
skinparam classAttributeIconSize 0
skinparam linetype ortho
skinparam nodesep 40
skinparam ranksep 50
skinparam class {
  BackgroundColor #FFFFFF
  BorderColor #3B5B8C
  ArrowColor #333333
  HeaderBackgroundColor #EEF3FB
}
skinparam class<<DTO>> {
  BackgroundColor #FBFBF2
  BorderColor #8C7B3B
}
skinparam class<<entity>> {
  BackgroundColor #F2F8F2
  BorderColor #3B8C4B
}
hide empty members
hide circle
"""


def dtos_of(name, mnames):
    found = []
    c = CLASSES[name]
    texts = [p + " " + r for v, n, p, r, _ in c["methods"] if n in mnames]
    for t in texts:
        for d in DTO_NAMES:
            base = d.split("<")[0]
            if re.search(r"\b" + re.escape(base) + r"\b", t) and d not in found:
                found.append(d)
    return found


def class_diagram(flow, used):
    names = [a for k, a, _ in flow["parts"] if a in CLASSES]
    parts = [CLS_HEAD, "left to right direction"]
    dtos = []
    for n in names:
        k = CLASSES[n]["kind"]
        mf = used.get(n, [])
        if k == "entity":
            parts.append(class_block(n, mf, True))
        elif k in ("controller", "service"):
            # dependencies on classes in this diagram only
            c = CLASSES[n]
            blk = [f'class "{n}" as {alias(n)} <<{"control" if k == "controller" else "service"}>> {{']
            for v, an, t, _ in c["attrs"]:
                if t in names or t in ("string",) or k == "controller" and t in names:
                    blk.append(f"  {v}{an}: {t}")
            for v, mn, p, r, _ in c["methods"]:
                if mn in mf:
                    blk.append(f"  {v}{mn}({clean(params_sig(p))}): {clean(r)}")
            blk.append("}")
            parts.append("\n".join(blk))
        else:
            parts.append(class_block(n, mf, False))
        for d in dtos_of(n, mf):
            if d not in dtos:
                dtos.append(d)
    for d in dtos:
        parts.append(class_block(d))
    for a, b in calls(flow):
        ka, kb = CLASSES[a]["kind"], CLASSES[b]["kind"]
        if ka == "view":
            parts.append(f"{alias(a)} ..> {alias(b)}")
        elif kb == "entity":
            parts.append(f"{alias(a)} ..> {alias(b)}")
        else:
            parts.append(f"{alias(a)} --> {alias(b)}")
    for n in names:
        mf = used.get(n, [])
        for d in dtos_of(n, mf):
            parts.append(f"{alias(n)} ..> {alias(d)}")
    parts.append("@enduml")
    return "\n".join(parts)


def overall():
    parts = [CLS_HEAD, "top to bottom direction", "hide members", "skinparam nodesep 25", "skinparam ranksep 90"]
    groups = [("Presentation API", "controller"), ("Business Logic", "service"), ("Entities", "entity")]
    for title, kind in groups:
        parts.append(f'package "{title}" {{')
        for n, c in CLASSES.items():
            if c["kind"] == kind:
                st = {"controller": "control", "service": "service", "entity": "entity"}[kind]
                parts.append(f'  class "{n}" as {alias(n)} <<{st}>>')
        parts.append("}")
    seen = set()
    for n, c in CLASSES.items():
        if c["kind"] in ("controller", "service"):
            for v, an, t, _ in c["attrs"]:
                if t in CLASSES and CLASSES[t]["kind"] == "service" and (n, t) not in seen and not (c["kind"] == "controller" and t == "AuthService"):
                    seen.add((n, t)); parts.append(f"{alias(n)} --> {alias(t)}")
    for f in FLOWS:
        for a, b in calls(f):
            if CLASSES[a]["kind"] == "service" and CLASSES[b]["kind"] == "entity" and (a, b) not in seen:
                seen.add((a, b)); parts.append(f"{alias(a)} ..> {alias(b)}")
    parts.append("@enduml")
    return "\n".join(parts)


POLYLINE = {"flow09"}


def main():
    errs = []
    meta = []
    allused = {}
    for i, f in enumerate(FLOWS, 1):
        used, e = used_methods(f)
        errs += e
        for k, v in used.items():
            allused.setdefault(k, set()).update(v)
        fid = f"flow{i:02d}"
        open(f"{OUT}/{fid}_seq.puml", "w").write(seq_text(f))
        cd = class_diagram(f, used)
        if fid in POLYLINE:  # Graphviz crashes on ortho routing for these
            cd = cd.replace("skinparam linetype ortho", "skinparam linetype polyline")
        open(f"{OUT}/{fid}_class.puml", "w").write(cd)
        meta.append(fid)
    open(f"{OUT}/overall_class.puml", "w").write(overall())
    # methods never used in any sequence (controllers/services)
    unused = []
    for n, c in CLASSES.items():
        if c["kind"] in ("controller", "service"):
            for m in c["methods"]:
                if m[1] not in allused.get(n, set()):
                    unused.append(f"{n}.{m[1]}")
    print("ERRORS:", len(errs)); print("\n".join(errs))
    print("UNUSED:", ", ".join(unused))
    print(len(meta), "flows")

if __name__ == "__main__":
    main()
