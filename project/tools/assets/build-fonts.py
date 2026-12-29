# NanumSquare TTF를 unicode-range 조각 WOFF2와 fonts.css로 만든다.
# 브라우저는 화면에 나온 글자가 든 조각만 받으므로, 먼저 보이는 화면의 글자를 작은 조각으로 나눈다.
# 화면 문구에 새 글자가 많이 늘었을 때만 다시 실행한다. 빠진 글자는 rest 조각이 받는다.
# 준비: pip install fonttools brotli
# 사용법: python project/tools/assets/build-fonts.py
import re
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parents[3]
SOURCE = ROOT / "project" / "assets" / "font"
TARGET = ROOT / "public" / "font"
STYLESHEET = ROOT / "src" / "components" / "layout" / "fonts.css"
WEIGHTS = {"L": 300, "R": 400, "B": 700, "EB": 800}


COMMENT = re.compile(r"/\*.*?\*/|(?<!:)//[^\n]*", re.DOTALL)
# 어느 화면에서나 먼저 보이는 틀과 홈
FIRST_VIEW = ("components/layout", "components/home")
# 첫 화면 다음으로 바로 여는 메뉴 화면
MENU_VIEW = ("app", "components")


def characters_in(*directories):
    characters = set()
    for directory in directories:
        for path in (ROOT / "src" / directory).rglob("*.ts*"):
            is_hidden_page = "dev" in path.parts or "test" in path.parts
            if ".test." in path.name or is_hidden_page:
                continue
            text = COMMENT.sub("", path.read_text(encoding="utf-8"))
            characters.update(map(ord, text))
    return characters


def common_hangul():
    # KS X 1001 완성형 2,350자
    result = set()
    for lead in range(0xB0, 0xC9):
        for trail in range(0xA1, 0xFF):
            result.add(ord(bytes([lead, trail]).decode("euc-kr")))
    return result


def drawable_characters():
    # 원본에는 한자 4,890자 등이 획 없는 빈 글리프로 들어 있다.
    # 담으면 화면에서 글자가 사라지므로, 빼서 시스템 글꼴이 그리게 한다.
    font = TTFont(SOURCE / "NanumSquareR.ttf")
    glyphs = font["glyf"]
    blank = {0x20, 0xA0}
    return {
        code for code, name in font.getBestCmap().items()
        if code in blank or glyphs[name].numberOfContours != 0
    }


def unicode_range(characters):
    ranges = []
    for code in sorted(characters):
        if ranges and code == ranges[-1][1] + 1:
            ranges[-1][1] = code
        else:
            ranges.append([code, code])
    return ",".join(
        f"U+{first:X}" if first == last else f"U+{first:X}-{last:X}"
        for first, last in ranges
    )


# 넓은 블록 단위로 선언해 스타일시트를 줄인다. 겹치는 글자는 나중에 선언한 조각이 우선한다.
def declared_range(name, characters):
    if name == "common":
        return "U+AC00-D7A3"
    return unicode_range(characters)


def main():
    TARGET.mkdir(parents=True, exist_ok=True)
    supported = drawable_characters()
    basic = set(range(0x20, 0x7F)) | {0xA0}
    first = (characters_in(*FIRST_VIEW) | basic) & supported
    menu = (characters_in(*MENU_VIEW) & supported) - first
    core = ((characters_in("lib") | set(range(0xA0, 0x100))) & supported) - first - menu
    common = (common_hangul() & supported) - first - menu - core
    slices = {
        "rest": supported - first - menu - core - common,
        "common": common,
        "core": core,
        "menu": menu,
        "first": first,
    }
    rules = ["/* project/tools/assets/build-fonts.py가 생성한 파일이다. */"]

    for suffix, weight in WEIGHTS.items():
        for name, characters in slices.items():
            font = TTFont(SOURCE / f"NanumSquare{suffix}.ttf")
            options = subset.Options()
            options.flavor = "woff2"
            options.layout_features = ["*"]
            worker = subset.Subsetter(options)
            worker.populate(unicodes=characters)
            worker.subset(font)
            filename = f"NanumSquare{suffix}-{name}.woff2"
            font.flavor = "woff2"
            font.save(TARGET / filename)
            rules.append(
                '@font-face{font-family:"NanumSquare";'
                f'src:url("/font/{filename}") format("woff2");'
                f"font-weight:{weight};font-style:normal;font-display:swap;"
                f"unicode-range:{declared_range(name, characters)}}}"
            )

    STYLESHEET.write_text("\n".join(rules) + "\n", encoding="utf-8")


main()
