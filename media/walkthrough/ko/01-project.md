# IMDE 프로젝트 준비

IMDE는 `imde.json` 또는 `tools/imde/imde.py`가 포함된 SDK 프로젝트에서만 활성화됩니다.

1. VS Code로 SDK 프로젝트 디렉터리 또는 SDK 프로젝트를 포함하는 상위 작업 영역 디렉터리를 엽니다.
2. IMDE는 프로젝트 표식(`imde.json` 또는 `tools/imde/imde.py`)을 기준으로 SDK 프로젝트를 찾으며, 작업 영역의 상위 디렉터리와 최대 3단계 하위 디렉터리를 검색합니다. 자동 검색이 모호하면 `imde.projectDir`을 설정하세요.
3. 왼쪽 활동 표시줄에서 **IMDE** 뷰를 엽니다. **환경**, **펌웨어 컴파일 및 그래픽 구성**, **빌드 결과물** 세 가지 뷰가 표시됩니다.

프로젝트 인식에 성공하면 상태 검사와 빌드 명령이 올바른 SDK 루트 디렉터리를 자동으로 찾습니다.

> IMDE가 “not an IMDE project”를 표시하면 먼저 프로젝트에 `imde.json` 또는 `tools/imde/imde.py`가 있는지 확인한 후 `imde.projectDir`을 확인하세요.
