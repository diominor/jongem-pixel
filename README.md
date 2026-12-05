# jongem-pixel

도트 스프라이트를 **글자로** 쓰고 캔버스에 그리는 작은 라이브러리입니다. 그리고 "이게 예쁜가"를 따지는 **기준과 검사기**가 함께 들어 있습니다. 이미지 파일도, 의존성도 없습니다.

> **English.** A small, dependency-free TypeScript library for pixel art sprites written as text and drawn on a canvas, plus a written quality standard and a checker for it. The standard is the list of mistakes pixel artists have named (pillow shading, stray pixels, too many colors, broken outlines and more), drawn from well-known tutorials; the checker measures the ones that can be measured and leaves the rest as a checklist for the eye. It ships four community palettes, a seeded generator for ships, creatures and robots, a CLI that checks sprites and renders PNGs, a preview page, and an agent skill (`/jongem-pixel`). Install with `npm install github:diominor/jongem-pixel`.

![예시 스프라이트](docs/img/pickups.png)

위 여섯 개는 모두 아래 같은 글자입니다 ([examples/pickups.json](examples/pickups.json)).

```ts
import { drawSprite, sprite } from 'jongem-pixel';

const coin = sprite(`
  ...kkkk...
  .kkyyyykk.
  .kywyyyok.
  kywyooyyok
  kyyyoyyyok
  kyyyoyyyok
  kyyyooyyok
  .kyyyyook.
  .kkooookk.
  ...kkkk...
`, { k: '#1a1c2c', y: '#ffcd75', o: '#ef7d57', w: '#f4f4f4' });

drawSprite(ctx, coin, x, y, 4);   // 4배 확대. 픽셀이 뭉개지지 않습니다.
```

## 무엇이 예쁜 도트인가: 기준

"예쁘다"는 잴 수 없지만, 도트가 **어색해 보이는 이유**에는 대부분 이름이 붙어 있습니다. 도트 작가들이 오래전부터 정리해 온 실수 목록이고, 널리 읽히는 튜토리얼마다 같은 항목이 나옵니다. 이 저장소의 기준은 그 목록을 8~32픽셀짜리 게임 스프라이트에 맞게 옮긴 것입니다.

기준은 세 부분입니다. 첫째는 도구가 잽니다. 둘째는 눈으로 봐야 합니다. 셋째는 캐릭터용이고 둘 다 있습니다.

**검사를 모두 통과해도 예쁘다는 뜻은 아닙니다.** 알려진 실수가 없다는 뜻이고, 그다음은 취향입니다.

![같은 공, 네 가지 셰이딩](docs/img/mistakes.png)

왼쪽부터: 필로우 셰이딩(가운데로 갈수록 밝아짐), 빛이 왼쪽 위에서 오는 올바른 셰이딩, 낱개 픽셀이 흩어진 노이즈, 색 차이가 거의 없는 경우. 검사기는 둘째만 통과시킵니다.

### 도구가 재는 것

| 규칙 | 기준 | 이유 | 출처 |
| --- | --- | --- | --- |
| `color-count` | 스프라이트 하나에 8색 이하. 외곽선 하나, 재질마다 세 단계 정도 | 비슷한 색 여럿보다 대비가 큰 색 몇 개가 잘 읽힙니다 | Yu-2 |
| `similar-colors` | 거의 같은 두 색이 없을 것 | 가까운 색은 섞여 보이고 명암 단계가 사라집니다 | Yu-2 |
| `off-palette` | 모든 색이 정한 팔레트 안에 있을 것 | 팔레트를 공유해야 한 게임처럼 보입니다 | Lospec, Yu-1 |
| `set-color-count` | 한 게임의 스프라이트 전체가 16색 이하 | 위와 같음 | Lospec, Yu-1 |
| `stray-pixels` | 이웃과 색이 다른 낱개 픽셀은 눈이나 반짝임 정도만 | 낱개 픽셀은 노이즈로 읽힙니다. 형태는 덩어리로 만듭니다 | cure, Yu-1 |
| `floating-pixels` | 형태에서 떨어져 떠 있는 한두 픽셀이 없을 것 | 위와 같음 | cure |
| `thin-parts` | 1픽셀 두께로 3픽셀 이상 이어지는 팔다리나 줄기가 없을 것 | 가는 부분은 작은 크기에서 사라집니다 | Yu-2 |
| `broken-outline` | 외곽선은 전부 두르거나 아예 없거나 | 군데군데 끊긴 선은 미완성으로 보입니다. 빛 받는 쪽을 일부러 뺀 경우는 괜찮습니다 | Yu-1, cure |
| `thick-outline` | 외곽선은 1픽셀 두께 | 모서리가 겹치면 선이 울퉁불퉁해집니다 | Yu-1 |
| `pillow-shading` | 사방에서 가운데로 갈수록 밝아지는 명암이 아닐 것 | 광원을 무시해서 형태가 납작해집니다 | Yu-2, cure |
| `light-from-below` | 밝은 쪽이 위일 것 | 위에서 오는 빛이 자연스럽게 읽힙니다 | Yu-2, saint11 |
| `set-light` `set-outline` | 한 게임의 모든 스프라이트가 같은 빛 방향, 같은 외곽선 규칙 | 섞이면 다른 게임에서 가져다 붙인 것처럼 보입니다 | saint11 |
| `heavy-dither` | 체크무늬 디더링은 거의 쓰지 않을 것 | 작은 스프라이트에서는 질감이 아니라 노이즈가 됩니다 | Yu-1, cure |
| `small-on-canvas` | 형태가 캔버스 대부분을 채울 것 | 디테일에는 픽셀이 필요합니다 | 자체 규칙 |
| `lost-on-background` | 가장자리가 배경과 밝기 차이가 날 것 | 찾을 수 없는 스프라이트는 읽히지 않습니다 | Yu-2, saint11 |
| `frame-size` `frame-volume` `duplicate-frame` | 애니메이션 프레임은 같은 캔버스, 비슷한 픽셀 수, 서로 다른 그림 | 몸은 움직여도 부피를 유지합니다 | saint11 |
| (라이브러리가 보장) | 정수 배율, 보간 없음, 정수 좌표 | 픽셀 크기가 섞이거나 흐려지면 바로 티가 납니다 | Yu-1 |

`FIX`는 알려진 실수입니다. `CHECK`는 의도일 수도 있으니 그림을 보고 판단합니다.

### 눈으로 보는 것

그림을 렌더링해서 열어 놓고 하나씩 답합니다. "아니오"가 나오면 고칠 곳입니다.

1. **실루엣**: 한 가지 색으로 칠해도 무엇인지 알아볼 수 있는가 (saint11)
2. **게임 크기에서**: 확대하지 않고 실제 크기로 봐도 한눈에 읽히는가
3. **빛 하나**: 빛이 한 방향에서 오고, 받는 곳에 하이라이트, 반대쪽에 그림자가 있는가 (Yu-2)
4. **형태**: 명암이 공, 상자, 원통 같은 입체를 설명하는가, 외곽선을 안쪽으로 따라 그리기만 했는가 (Yu-1, Yu-2)
5. **밴딩 없음**: 명암 띠가 외곽선이나 서로와 나란히 겹쳐 달리지 않는가. 도구가 못 잡습니다 (Yu-1, cure)
6. **계단 없음**: 곡선의 계단 길이가 3, 2, 1, 1, 2, 3처럼 고르게 변하는가. 도구가 못 잡습니다 (Yu-1, cure)
7. **색상 이동**: 그림자는 차가운 쪽, 하이라이트는 따뜻한 쪽으로 색이 기우는가. 좋은 팔레트에는 이미 들어 있습니다 (cure)
8. **가장자리**: 바깥 가장자리에 중간색을 써서 부드럽게 만들지 않았는가. 배경을 모르니 테두리 얼룩이 됩니다 (Yu-1)
9. **초점**: 대비가 가장 큰 곳이 플레이어가 봐야 할 곳인가
10. **개성**: 격자에 맞춘 뻣뻣한 모양인가, 기울기나 곡선이나 자기만의 특징이 있는가 (Yu-2)
11. **가족**: 같은 게임의 다른 스프라이트와 팔레트, 외곽선, 빛, 디테일 수준이 같은가

![실루엣](docs/img/pickups-silhouette.png)

실루엣 검사입니다. `render --silhouette`가 만듭니다.

### 캐릭터: 귀엽고 호감 가는가

캐릭터는 물건보다 할 일이 하나 더 있습니다. 살아 있어 보이고, 플레이어가 좋아해야 합니다. 얼굴이 왜 귀여워 보이는지는 연구된 주제이고, 스프라이트 크기에서는 비율 몇 가지로 정리됩니다.

![같은 주인공, 두 가지 비율](docs/img/appeal.png)

왼쪽은 사실적인 비율입니다. 머리가 작고, 눈이 한 픽셀이고 높이 붙었고, 머리가 네모납니다. 오른쪽은 머리가 키의 60%이고, 눈이 두 픽셀 높이로 머리 아래쪽에 넓게 놓였고, 모서리가 둥급니다. 검사기 점수는 50과 100입니다.

스프라이트 파일에 `"characters": ["hero", "cat"]`처럼 이름을 적거나 `--character`를 붙이면 아래 검사가 추가됩니다. 모두 `CHECK`입니다. 악당은 일부러 어길 수 있습니다.

| 규칙 | 기준 | 이유 | 출처 |
| --- | --- | --- | --- |
| `no-eyes` | 형태 안쪽에, 외곽선과 떨어진 눈이 있을 것 | 눈이 있어야 살아 있어 보입니다 | Disney |
| `faint-eyes` | 눈이 얼굴에서 가장 어둡거나 가장 밝을 것 | 플레이어가 봐야 할 곳이 얼굴입니다 | Yu-2 |
| `high-eyes` | 눈이 머리의 가운데 또는 그 아래에 있을 것 | 이마가 넓고 눈이 낮은 것이 아기 얼굴의 대표 특징입니다 | Lorenz, Glocker |
| `tiny-eyes` | 머리에 자리가 있으면 눈이 한 픽셀보다 클 것 | 큰 눈은 아기 얼굴의 특징입니다 | Lorenz, Glocker |
| `close-eyes` | 두 눈이 2픽셀 이상, 눈 너비 이상 떨어질 것 | 너무 붙으면 이 크기에서는 한 덩어리로 보입니다 | 자체 규칙 |
| `small-head` | 머리가 키의 40% 이상. 절반(2등신)이 흔합니다 | 큰 머리는 아기 얼굴의 특징이고, 얼굴에 픽셀을 줄 유일한 방법입니다 | Lorenz, Glocker |
| `boxy-head` | 머리가 사각형을 모서리까지 채우지 않을 것 | 둥근 형태는 친근하게, 네모는 튼튼하게, 뾰족한 형태는 위험하게 읽힙니다 | Lorenz, 캐릭터 디자인의 형태 언어 |

호감도(appeal) 점수는 100에서 시작해 걸린 항목마다 깎입니다(눈 없음 40점, 나머지 10~20점). **특징의 개수를 센 것이지 매력을 판정한 것이 아닙니다.**

눈으로 보는 것:

1. **살아 있는가**: 그림이 나를 마주 보는가. 아니면 눈부터 고칩니다
2. **형태가 역할을 말하는가**: 친구는 둥글게, 튼튼한 것은 네모나게, 위험한 것은 뾰족하게 (Disney, 형태 언어)
3. **기억할 특징 하나**: 머리 삐침, 큰 귀, 목도리, 꼬리. 두 단어로 말할 수 있는가 (Yu-2)
4. **거울이 아닐 것**: 하이라이트, 삐침, 기울기 중 무언가는 한쪽으로 치우쳤는가. 완벽한 대칭은 뻣뻣합니다 (Disney)
5. **짧은 팔다리**: 짧고 굵은가 (Lorenz, Yu-2)
6. **볼터치와 입**: 눈 아래 따뜻한 색 한두 픽셀. 그 이상은 노이즈입니다
7. **주인공과 적의 실루엣이 다른가**

![예시 캐릭터](docs/img/characters.png)

### 출처

- **Yu-1**: Derek Yu, [Pixel Art Tutorial: Basics](https://www.derekyu.com/makegames/pixelart.html)
- **Yu-2**: Derek Yu, [Pixel Art: Common Mistakes](https://www.derekyu.com/makegames/pixelart2.html)
- **cure**: cure, [The Pixel Art Tutorial](https://pixeljoint.com/forum/forum_posts.asp?TID=11299) (Pixel Joint, 2010)
- **saint11**: Pedro Medeiros, [Pixel Art Tutorials](https://saint11.art/blog/pixel-art-tutorials/)
- **Lorenz**: Konrad Lorenz의 아기 도식(Kindchenschema, 1943). 큰 머리, 크고 낮게 놓인 눈, 둥근 얼굴이 귀엽게 보인다는 관찰
- **Glocker**: Glocker 외, "Baby Schema in Infant Faces Induces Cuteness Perception and Motivation for Caretaking in Adults", Ethology, 2009. 위 관찰을 실험으로 잰 논문
- **Disney**: Frank Thomas, Ollie Johnston, "The Illusion of Life"(1981)의 애니메이션 12원칙 중 appeal과 solid drawing
- **Lospec**: [팔레트 목록](https://lospec.com/palette-list)과 [튜토리얼 모음](https://lospec.com/pixel-art-tutorials)

규칙은 원문을 옮긴 것이 아니라 풀어 쓴 것입니다. "8색", "16색" 같은 수치는 원문의 숫자가 아니라 작은 게임 스프라이트에 맞춰 이 프로젝트가 정한 값입니다. 전체 기준은 [skills/jongem-pixel/reference/criteria.md](skills/jongem-pixel/reference/criteria.md)에 있습니다.

## 설치

```bash
npm install github:diominor/jongem-pixel
```

pnpm, yarn, bun도 같습니다. 빌드된 JavaScript와 타입이 들어 있어 설치 때 빌드하지 않습니다. Node 22 이상(CLI와 테스트용).

## 검사하고 그려 보기

스프라이트를 JSON 파일로 두면 CLI가 검사하고 PNG로 그려 줍니다.

```bash
npx jongem-pixel check art.json --palette sweetie-16 --background '#333c57'
npx jongem-pixel render art.json --out art.png --scale 8 --background '#333c57'
npx jongem-pixel render art.json --out shape.png --silhouette
npx jongem-pixel check art.json --character      # 캐릭터 검사 추가
```

```
ball-pillow: score 85, 10x10, 5 colors, outline full, light centered
  FIX   pillow-shading: The shading gets lighter toward the middle on every side. ...
ball-lit: score 100, 10x10, 6 colors, outline full, light top-left
ball-noisy: score 85, 10x10, 6 colors, outline full, light top-left
  FIX   stray-pixels: 9 single pixels stand alone in their color. ... (at 4,2 3,3 7,3 2,4 5,4 3,5)
```

`FIX`가 남아 있으면 종료 코드가 1입니다. 파일 하나에 스프라이트 여러 개(`sprites`)나 애니메이션(`frames`)을 넣으면 서로 비교하는 검사도 함께 돕니다. 코드에서는 `critique(sprite, options)`, `critiqueSet`, `critiqueFrames`, `critiqueCharacter`입니다.

브라우저에서 고치면서 보려면:

```bash
git clone https://github.com/diominor/jongem-pixel && cd jongem-pixel
npm install && npm run preview
```

글자를 고치면 그림, 실루엣, 검사 결과가 바로 바뀝니다.

## 팔레트

커뮤니티에서 널리 쓰는 팔레트 네 개가 들어 있습니다. 값은 Lospec에 공개된 그대로입니다.

| 이름 | 만든 이 | 성격 |
| --- | --- | --- |
| `sweetie-16` (기본) | GrafxKid | 균형 잡히고 선명. 색 단계가 분명합니다 |
| `pico-8` | Lexaloffle (PICO-8) | 강하고 바로 레트로 |
| `dawnbringer-16` | DawnBringer | 차분하고 흙빛 |
| `endesga-32` | ENDESGA | 색상마다 단계가 많아 큰 스프라이트용 |

```ts
import { palette } from 'jongem-pixel';
palette('sweetie-16');   // ['#1a1c2c', '#5d275d', ...]
```

## 자동 생성

![생성된 스프라이트](docs/img/generated.png)

```ts
import { generateSprite } from 'jongem-pixel';
const enemy = generateSprite({ kind: 'creature', seed: 3, palette: 'sweetie-16' });
```

종류는 `ship`, `creature`, `robot`입니다. 틀(마스크)의 절반을 시드로 채우고 좌우로 비춘 뒤, 왼쪽 위 빛으로 명암을 넣고 외곽선을 두릅니다. 같은 시드는 같은 그림입니다. 적, 아이템, 임시 그림에 쓰기 좋고, 결과는 손으로 쓴 것과 같은 데이터라 고칠 수 있습니다. 이름 있는 주인공은 여전히 손으로 그리는 편이 낫습니다.

## 다루기

```ts
import { flipX, frameAt, outline, recolor, silhouette, sprite } from 'jongem-pixel';

flipX(hero);                               // 반대쪽을 보게
recolor(slime, { '#38b764': '#3b5dc9' });  // 색만 바꾼 변종
outline(shape, '#1a1c2c');                 // 1픽셀 외곽선 두르기
frameAt(hopFrames, seconds, 8);            // 초당 8프레임 애니메이션의 현재 프레임
```

![슬라임 점프 프레임](docs/img/slime-hop.png)

## 게임에 붙일 때

- 배율은 정수로, 한 화면의 모든 스프라이트에 같은 값을 씁니다.
- 캔버스 자체가 CSS로 늘어나는 게임(예: 540×960 무대를 화면에 맞춰 줄이는 JonGem 셸)에서는 브라우저가 한 번 더 보간합니다. 캔버스에 `image-rendering: pixelated`를 주면 가장자리가 또렷해집니다.
- `flipX`, `recolor`, `outline`의 결과는 한 번 만들어 두고 씁니다. 매 프레임 새로 만들면 캐시가 듣지 않습니다.
- 그리기는 그리기 계층에만 둡니다. 규칙과 충돌 판정은 스프라이트를 읽지 않습니다.

## 에이전트 스킬

Claude Code에서는 [jongem-skills](https://github.com/diominor/jongem-skills) 마켓플레이스로 설치합니다.

```
/plugin marketplace add diominor/jongem-skills
/plugin install jongem-pixel@jongem-skills
```

`/jongem-pixel 열쇠, 상자, 박쥐 적을 sweetie-16으로`처럼 말하면, 스킬이 글자로 그리고 → 검사하고 → PNG로 렌더링해 직접 보고 → 고치기를 반복한 뒤 게임에 연결합니다. 다른 에이전트는 `skills/jongem-pixel/` 폴더를 복사해 씁니다.

## 한계

- 검사기는 알려진 실수를 걸러 낼 뿐입니다. 밴딩과 곡선의 계단은 못 잡고, 매력이 있는지는 판단하지 못합니다.
- 호감도 점수는 눈, 머리 비율, 둥근 정도만 봅니다. 옆모습이나 눈이 하나인 캐릭터, 눈이 외곽선에 붙은 캐릭터는 제대로 재지 못합니다.
- `pillow-shading`과 빛 방향 판정은 밝기 분포로 추정합니다. 일부러 가운데가 빛나는 물체(전구, 불꽃)는 `FIX`로 잘못 잡힐 수 있습니다.
- 생성기는 좌우 대칭 틀 세 가지뿐입니다.
- 32픽셀을 넘는 섬세한 그림은 Piskel이나 Aseprite 같은 편집기로 그리는 편이 낫습니다.
- 회전과 임의 배율은 지원하지 않습니다. 픽셀을 지키기 위해 일부러 뺐습니다.

## 개발

```bash
npm run typecheck
npm test
npm run build                 # dist/를 다시 만듭니다. 소스를 고쳤으면 dist/도 함께 커밋합니다.
sh examples/make-images.sh    # docs/img의 그림을 다시 만듭니다.
```

## 참고한 프로젝트

코드를 가져오지는 않았습니다.

- [zfedoran/pixel-sprite-generator](https://github.com/zfedoran/pixel-sprite-generator): 틀을 무작위로 채우고 좌우로 비추는 생성 방식
- [Piskel](https://github.com/piskelapp/piskel), [Pixelorama](https://github.com/Orama-Interactive/Pixelorama), [Aseprite](https://github.com/aseprite/aseprite): 손으로 그릴 때 쓰는 편집기. 이 라이브러리가 대신하지 않습니다

## 라이선스

[MIT](./LICENSE)
