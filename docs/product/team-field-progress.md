# [U10] Keep earned field position visible

Baseline: `7d4e1d180c7a7b5034dc3637681b78ebcbafcb33`. Same feature branch, `fix/onboarding-flow`; production/main is unchanged.

The owner saw Hodu return to an apparently identical place after advancing. The possession already retained the stopped ball's spot. Formation puts the runner behind that line for the next handoff, while the following camera recenters the view. The result previously hid the blue line and the minimap had no distance label, so this looked like lost progress.

The result now shows the next blue starting line at the stopped ball. That exact line remains for the next formation. The fixed-field minimap shows the same blue line and its distance to the end zone, even when the camera moves. The result and preparation cue explain that Hodu lines up behind the ball to receive it again. First-down renewal keeps this field reference; growth comparison and receiving retain their existing presentation.

No rules, formation coordinates, handoff mechanics, camera framing, physics or tuning changed. Development versions remain identified by the source commit shown in the information menu, following the existing release policy.

Validation:
- Before: 254/254 tests passed. Three new renderer regressions failed on the baseline because the stopped-ball line was hidden.
- After: 257/257 tests passed. At 1280×800, 900×640 and 390×844, short gains and first downs preserve the blue-line coordinate, minimap coordinate and end-zone distance through the next attempt. Growth comparison keeps its prior presentation.
- Actual model handoffs in both directions: line spots 0, 1, 5 and 6 world units lead to carrier positions offset 1.8 units behind each corresponding line. They do not return to the midfield handoff position.
- Native baseline preview: a 6.9-yard gain retained the next attempt's 3.1-yard target distance, but had no visible stopped-ball line or minimap distance.
- Updated preview browser verification is recorded below after deployment.

The earlier complete Playwright clock/occlusion matrix remains incomplete; these targeted checks do not replace it or establish beginner comprehension.

Recovery: from a clean checkout, `git switch --detach 7d4e1d180c7a7b5034dc3637681b78ebcbafcb33`; return with `git switch fix/onboarding-flow`.
