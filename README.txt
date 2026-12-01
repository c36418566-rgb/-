감염병 탐험대 (HTML/CSS/JavaScript, 설치 필요 없음)

실행 방법
1) 압축을 풀고, 그 폴더에서 터미널을 연다.
2) 아래 중 하나를 실행한다.
     python3 -m http.server 8080
     또는  npx serve -l 8080
3) 브라우저에서 http://localhost:8080 을 연다.
   (index.html을 그냥 더블클릭해도 대부분 열린다.)

참고
- 주소 끝에 ?unlock=all 을 붙이면 모든 단계가 열린다(확인용).
- 역할 선택 화면의 "기록 지우고 처음부터" 버튼으로 진행 기록을 지울 수 있다.
- tests/ 폴더: 점검 도구 (node tests/progress-test.js, node tests/quiz-test.js).
  실행하려면 tests 폴더에서 npm install 이 필요하다.
