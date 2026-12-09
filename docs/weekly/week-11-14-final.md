# 11–14주차(추정) 개발 기록: 안정화와 최종 안정본

기간: 2026-11-12 ~ 2026-12-09 · 작성자: 박초원 / AllaboutZENA · 도구: Claude Code 보조

W10까지 요구사항 R01–R08을 모두 구현했다. 11–14주차에는 오류·복구 검증, 의존성·보안 정비, 서버 밖 백업, 최종 안정본(v1.0.0)과 시연 영상을 준비했다. 학생 사용성 확인(#3)은 자료만 준비했고 아직 진행하지 않았다.

## 실제 수행한 작업

| 작업 | Issue | 결과 |
| --- | --- | --- |
| API 보안 업데이트(express 5.3, body-parser·qs 취약점) · Expo SDK 58.1 패치 · iCloud 사본 `.gitignore` | [#44](https://github.com/AllaboutZENA/msp-2026-one-step/issues/44) | audit 0건, expo-doctor 20/20, EC2 배포 |
| 알림 예약 실패 재현(T12): 가짜 OS 알림 API로 오류 전달·데이터 불변·재시도 확인 | [#45](https://github.com/AllaboutZENA/msp-2026-one-step/issues/45) | 앱 단위 테스트 9개, Test-Plan 15/15 |
| DB 백업 서버 밖 보관과 복원 확인(`infra/ec2/pull-backup.sh`) | [#46](https://github.com/AllaboutZENA/msp-2026-one-step/issues/46) | 맥에 복사 후 복원, 운영 DB와 행 수 같음 |
| 설정 화면에서 배포 서버 주소 숨김 | [#47](https://github.com/AllaboutZENA/msp-2026-one-step/issues/47) | "HTTPS 보안 연결 · AWS 서버"로 표시 |
| 최종 시연 영상, develop → master, v1.0.0 | [#47](https://github.com/AllaboutZENA/msp-2026-one-step/issues/47) | 릴리스에 영상 첨부 |

## 확인과 배운 점

- 운영: 서버는 68일 동안 중단 없이 동작했다. 매일 백업과 인증서 자동 갱신 타이머가 돌고 있었다. 개발자 IP가 바뀔 때마다 SSH가 막혀, AWS에 다시 로그인한 뒤 보안 그룹의 /32 규칙을 바꿨다.
- 보안: `npm audit --omit=dev`로 실제 배포되는 의존성만 보면, Express가 끌어오는 body-parser·qs에 DoS 취약점이 있었다. 범위 안 업데이트로 해결했다. `npm update` 중 TypeScript가 지워지는 일이 있어서 `npm install`로 lock 기준을 되살린 뒤 확인했다.
- 공개 영상: 설정 화면에 배포 서버 주소(IP 포함)가 보였다. 앱이 HTTPS 서버에 연결된 경우 주소 대신 "HTTPS 보안 연결 · AWS 서버"를 보여 주도록 바꿨다. 녹화 시작 전에 앱을 완전히 종료해, 이전 화면이 영상 앞부분에 남지 않게 했다.
- iCloud: 바탕화면 동기화가 저장소 안에 `이름 2.확장자` 사본을 계속 만들었다(이번에 9개). 내용을 비교한 뒤 지우고, `.gitignore`로 커밋을 막았다.

## 아직 못 한 것

- 학생 사용성 확인(#3), 화면·데이터 구조 팀 합의(#4), 팀 정보 제출(#6)

## 다음 (W15)

- 최종 발표
- 사용성 확인을 진행하면 결과를 `docs/research/synthesis.md`에 정리하고 발표에 반영한다.
