/* VisualCS content — object detection: classification vs localisation vs detection vs segmentation, bounding boxes and IoU, non-maximum suppression, anchors and the YOLO grid, two-stage vs one-stage detectors, precision–recall curves and mAP, and choosing metrics for imbalanced (medical) data (sections A–M). Simulation: js/viz/object-detection.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  /** Intersection over union of boxes [x1, y1, x2, y2]. */
  function iou(a, b) { const w = Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])), h = Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1])), I = w * h, U = (a[2] - a[0]) * (a[3] - a[1]) + (b[2] - b[0]) * (b[3] - b[1]) - I; return U > 0 ? I / U : 0; }
  /* A 640 × 400 street scene: ground truth and raw detector outputs (before NMS). */
  const GT = [{ c: 'person', b: [80, 120, 170, 360] }, { c: 'person', b: [430, 140, 505, 350] }, { c: 'car', b: [200, 220, 410, 350] }, { c: 'car', b: [520, 240, 630, 330] }];
  const DET = [
    { c: 'person', s: 0.95, b: [85, 115, 175, 355] }, { c: 'person', s: 0.81, b: [70, 130, 165, 370] }, { c: 'person', s: 0.62, b: [95, 140, 185, 300] },
    { c: 'person', s: 0.88, b: [425, 150, 510, 345] }, { c: 'person', s: 0.40, b: [440, 130, 520, 330] }, { c: 'person', s: 0.55, b: [300, 60, 360, 200] },
    { c: 'car', s: 0.91, b: [205, 215, 405, 345] }, { c: 'car', s: 0.74, b: [190, 230, 380, 355] }, { c: 'car', s: 0.47, b: [525, 235, 625, 335] }, { c: 'car', s: 0.35, b: [10, 300, 90, 390] }
  ];
  /** Greedy non-maximum suppression per class; records each decision. */
  function nms(dets = DET, thr = 0.5) {
    const steps = [], keep = [], left = dets.map((d, i) => Object.assign({ i }, d)).sort((a, b) => b.s - a.s);
    while (left.length) { const top = left.shift(); keep.push(top); const gone = []; for (let k = left.length - 1; k >= 0; k--) if (left[k].c === top.c && iou(left[k].b, top.b) > thr) gone.push(left.splice(k, 1)[0]); steps.push({ keep: top, suppressed: gone.map(g => ({ d: g, iou: iou(g.b, top.b) })) }); }
    return { keep, steps };
  }
  /** Match detections of one class to ground truth (IoU ≥ t), precision/recall by rank and all-point interpolated AP. */
  function ap(cls, dets, gt = GT, t = 0.5) {
    const G = gt.filter(g => g.c === cls), used = new Array(G.length).fill(false), D = dets.filter(d => d.c === cls).sort((a, b) => b.s - a.s), rows = []; let tp = 0, fp = 0;
    D.forEach(d => { let best = -1, bi = 0; G.forEach((g, k) => { const v = iou(d.b, g.b); if (v > bi) { bi = v; best = k; } }); const ok = best >= 0 && bi >= t && !used[best]; if (ok) { used[best] = true; tp++; } else fp++; rows.push({ d, iou: bi, tp: ok, P: tp / (tp + fp), R: tp / G.length }); });
    const R = [0, ...rows.map(r => r.R)], P = [1, ...rows.map(r => r.P)]; for (let k = P.length - 2; k >= 0; k--) P[k] = Math.max(P[k], P[k + 1]);
    let A = 0; for (let k = 1; k < R.length; k++) A += (R[k] - R[k - 1]) * P[k];
    return { rows, ap: A, nGT: G.length };
  }
  function mAP(dets, t = 0.5) { const cs = ['person', 'car'], r = cs.map(c => ap(c, dets, GT, t)); return { per: Object.fromEntries(cs.map((c, k) => [c, r[k]])), map: r.reduce((s, x) => s + x.ap, 0) / cs.length }; }
  /* YOLO-style grid and anchors. */
  const GRID = [5, 4], ANCHORS = [[60, 160], [180, 110], [100, 100]];
  const cellOf = (b, W = 640, H = 400, S = GRID) => { const cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2; return [Math.floor(cx / (W / S[0])), Math.floor(cy / (H / S[1]))]; };
  /** Shape IoU of a box with each anchor (both centred) and the best anchor. */
  function bestAnchor(b) { const w = b[2] - b[0], h = b[3] - b[1], s = ANCHORS.map(([aw, ah]) => iou([-w / 2, -h / 2, w / 2, h / 2], [-aw / 2, -ah / 2, aw / 2, ah / 2])); return { s, k: s.indexOf(Math.max(...s)) }; }
  /** Classification metrics from a confusion matrix. */
  function metrics(tp, fp, fn, tn) { const P = tp + fp ? tp / (tp + fp) : 0, R = tp + fn ? tp / (tp + fn) : 0; return { acc: (tp + tn) / (tp + fp + fn + tn), P, R, F1: P + R ? 2 * P * R / (P + R) : 0 }; }
  VCS.det = { iou, GT, DET, nms, ap, mAP, GRID, ANCHORS, cellOf, bestAnchor, metrics };

  VCS.defineTopic('object-detection', {
    tagline: 'Classification says <b>what</b> is in an image; detection says what <b>and where</b> — a box and a label for every object. Detectors propose many overlapping boxes, score them, keep the best with <b>non-maximum suppression</b>, and are judged by <b>IoU</b>, <b>precision–recall</b> and <b>mAP</b>.',
    A: {
      what: 'Computer-vision tasks differ in output: image classification assigns one label to the whole image (object recognition); classification with localisation adds one bounding box; object detection finds every object instance with a class and a box (x, y, w, h); semantic segmentation labels every pixel with a class; instance segmentation separates individual objects at pixel level. The overlap of a predicted box with a ground-truth box is measured by intersection over union, IoU = area(A ∩ B)/area(A ∪ B); a detection usually counts as correct (true positive) if IoU ≥ 0.5 and the class matches. Detectors produce many candidate boxes around each object, so non-maximum suppression (NMS) sorts boxes by confidence, keeps the best one and removes others of the same class whose IoU with it exceeds a threshold, repeating until none are left. Classical detectors slid windows over the image and classified each one with hand-crafted features (HOG + SVM). Deep two-stage detectors (R-CNN → Fast R-CNN → Faster R-CNN) first propose regions (a Region Proposal Network with anchors) and then classify and refine each region from shared CNN features; one-stage detectors (YOLO, SSD, RetinaNet) predict classes and box offsets densely in a single pass: YOLO divides the image into an S × S grid, and the cell containing an object’s centre is responsible for it, predicting offsets relative to a few anchor boxes (prior shapes) and an objectness score. Anchors are matched to ground-truth boxes by shape IoU. Training uses a classification loss plus a box-regression loss (smooth L1 or IoU-based); focal loss handles the huge imbalance between background and object anchors. Deep learning improved accuracy (learned features, end-to-end training) and speed (shared convolutional features, one-stage designs running in real time on GPUs). Evaluation ranks all detections of a class by confidence and computes precision = TP/(TP + FP) and recall = TP/(number of ground-truth objects) down the list; average precision (AP) is the area under the interpolated precision–recall curve, and mAP averages AP over classes (COCO also averages over IoU thresholds 0.5:0.95). For image-level decisions with rare positives — such as cancer screening — accuracy is misleading; recall (sensitivity) matters most when missing a case is costly, precision when false alarms are costly, and F1 balances them.',
      why: 'Self-driving cars, medical imaging, retail, security and robotics all need to know where objects are, not just whether they exist. Understanding IoU, NMS and mAP is essential to build, compare and trust detectors.',
      problem: 'Find every object in an image with a correct class and a tight box, quickly, and measure how well that was done.',
      where: 'Autonomous driving (pedestrians, cars), medical imaging (nodules, polyps), retail shelf monitoring, surveillance, agriculture (fruit counting), document layout, sports analytics.',
      happens: 'Backbone CNN extracts features → head predicts class scores and box offsets per anchor / grid cell (or per proposal) → decode boxes → confidence threshold → NMS per class → final detections → evaluate with IoU matching, precision–recall and mAP.',
      model: '<b>Many witnesses pointing at the same suspect:</b> a detector asks thousands of witnesses (anchors) where people are; several point at the same person with slightly different outlines. NMS keeps the most confident witness and dismisses those pointing at the same spot. The judge (evaluation) then checks each claim against the real line-up: right person and enough overlap counts as correct.',
      outcomes: ['Distinguish classification, localisation, detection and segmentation.', 'Compute IoU between two boxes.', 'Apply non-maximum suppression.', 'Explain anchors, grid cells and one- vs two-stage detectors.', 'Compute precision, recall, AP and mAP.', 'Choose suitable metrics for imbalanced problems.']
    },
    B: {
      title: 'A street scene',
      story: 'A street photo contains two people and two cars. The detector outputs ten boxes: three around the first person, two around the second, two around the large car, one around the small car, one person “seen” in an empty window and one car hallucinated in the corner. NMS keeps the 0.95 person box and deletes the 0.81 and 0.62 boxes that overlap it with IoU 0.68 and 0.55; the same happens for the other objects. Matching the survivors to the ground truth at IoU ≥ 0.5 gives, for people, hits at ranks 1 and 2 and a false alarm (the window) at rank 3: AP = 1.0; for cars the hallucinated corner car comes last, AP = 1.0 as well, but evaluating the raw boxes without NMS turns the duplicates into false positives and lowers mAP to 0.92. In a different setting, a lung-cancer screen of 1 000 x-rays with 20 cancers, a model that says “no cancer” every time is 98 % accurate and useless — its recall is 0.',
      life: [['🚗', 'Self-driving car', 'Detect pedestrians and vehicles.'], ['🩻', 'Nodule detection on scans', 'Recall first.'], ['🛒', 'Shelf monitoring', 'Count products.'], ['👉', 'Many witnesses, one suspect', 'NMS.'], ['📏', 'How well do outlines overlap?', 'IoU.']],
      tech: [['Bounding box', '(x₁, y₁, x₂, y₂)', ''], ['IoU', 'Overlap / union', ''], ['NMS', 'Keep best, drop overlaps', ''], ['Anchor', 'Prior box shape', ''], ['mAP', 'Mean area under PR curves', '']],
      map: [['Witness', 'Candidate box', ''], ['Confidence', 'Score', ''], ['Dismiss repeats', 'NMS', ''], ['Line-up check', 'IoU ≥ 0.5 match', '']],
      reality: 'Modern detectors (YOLOv8, DETR, Faster R-CNN in torchvision) and the COCO metric (mAP@[.5:.95]) follow exactly these ideas; DETR replaces anchors and NMS with set prediction using transformers.'
    },
    C: {
      intro: 'A detector is a backbone, a head that over-predicts boxes, and a clean-up step.',
      math: `<div class="formula">IoU = |A ∩ B| / |A ∪ B| &nbsp;&nbsp; precision = TP/(TP + FP) &nbsp;&nbsp; recall = TP/(TP + FN) &nbsp;&nbsp; F1 = 2PR/(P + R)</div>
        <div class="formula" style="font-size:1rem">AP = Σ (Rₖ − Rₖ₋₁)·P_interp(Rₖ) &nbsp;&nbsp; mAP = mean AP over classes</div>`,
      diagram: {
        w: 1100, h: 200, title: 'One-stage detection pipeline', desc: 'A CNN backbone produces a feature grid; each cell predicts boxes relative to anchors with objectness and class scores; boxes are decoded, thresholded and cleaned with NMS, then evaluated against ground truth with IoU, precision–recall and mAP.',
        nodes: [['img', 10, 70, 120, 60, 'Image', '640×400', 'slate'], ['bb', 160, 70, 160, 60, 'Backbone', 'CNN features', 'blue'], ['head', 350, 70, 190, 60, 'Head', 'grid × anchors', 'purple'], ['dec', 570, 0, 170, 56, 'Decode + threshold', 'boxes, scores', 'amber'], ['nms', 570, 140, 170, 56, 'NMS', 'IoU > 0.5 removed', 'red'], ['out', 780, 70, 140, 60, 'Detections', 'class + box', 'green'], ['ev', 950, 70, 140, 60, 'Evaluate', 'IoU, PR, mAP', 'green']],
        edges: [['img', 'bb', ''], ['bb', 'head', ''], ['head', 'dec', ''], ['dec', 'nms', ''], ['nms', 'out', ''], ['out', 'ev', '']]
      },
      legend: [['blue', 'Features'], ['purple', 'Dense prediction'], ['amber', 'Decode'], ['red', 'Suppression'], ['green', 'Output']]
    },
    D: {
      intro: 'Compare the four vision tasks, slide a box across an object to see IoU change, watch NMS clean up duplicate detections, see which grid cell and anchor are responsible for each object, build the precision–recall curve and AP, and see why accuracy misleads on rare diseases.',
      whatif: 'Change the NMS IoU threshold: too low merges nearby objects, too high leaves duplicates — mAP changes accordingly.',
      reality: 'IoU, NMS, matching, precision–recall and AP are computed exactly (all-point interpolation, IoU ≥ 0.5) on a fixed set of ground-truth and detector boxes.'
    },
    E: [
      ['Vision tasks', 'Classification, localisation, detection, segmentation.', 'Choose the right output.', 'What vs where', 'Image', 'Label / box / mask', 'Measure overlap.'],
      ['IoU', 'Overlap / union of two boxes.', 'Defines a correct detection.', 'Area ratio', 'Two boxes', 'IoU ∈ [0, 1]', 'Remove duplicates.'],
      ['Non-maximum suppression', 'Keep best box; drop same-class overlaps.', 'One box per object.', 'Greedy by score', 'Scored boxes', 'Clean detections', 'Where do boxes come from?'],
      ['Anchors and grids', 'Cells and prior shapes predict boxes.', 'Dense, fast prediction.', 'Responsible cell, best anchor', 'Feature grid', 'Box predictions', 'Evaluate.'],
      ['Precision–recall and mAP', 'Rank, match, area under PR.', 'Fair detector comparison.', 'All-point AP', 'Detections + GT', 'AP per class, mAP', 'Pick metrics.'],
      ['Choosing metrics', 'Recall vs precision vs F1 vs accuracy.', 'Imbalanced, high-stakes tasks.', 'Cost of errors', 'Confusion matrix', 'Right metric', 'Done.']
    ],
    F: [
      { term: 'Detection vs recognition', alias: ['object detection', 'object recognition', 'image classification', 'localisation', 'localization', 'semantic segmentation', 'instance segmentation'], def: 'Recognition/classification: what is in the image. Detection: every object’s class and box. Segmentation: per-pixel labels.', purpose: 'Pick the right task and model.', how: 'Outputs: label → box → mask.', example: '2 people and 2 cars with boxes.', related: 'IoU', deep: '<p>Instance segmentation (Mask R-CNN) adds a mask per detected box.</p>' },
      { term: 'Intersection over union', alias: ['iou', 'intersection over union', 'jaccard'], def: 'Area of overlap ÷ area of union of two boxes.', purpose: 'Match predictions to ground truth; NMS.', how: 'IoU ≥ 0.5 → correct (PASCAL VOC).', example: '0.68 between two boxes on the same person.', related: 'mAP', deep: '<p>COCO averages AP over IoU 0.50, 0.55 … 0.95 to reward tight boxes.</p>' },
      { term: 'Non-maximum suppression', alias: ['nms', 'non maximum suppression', 'non-max suppression', 'duplicate boxes'], def: 'Greedy removal of lower-scored boxes overlapping a higher-scored box of the same class.', purpose: 'One detection per object.', how: 'Sort by score; keep top; drop IoU > threshold; repeat.', example: '10 boxes → 6.', related: 'Soft-NMS', deep: '<p>Soft-NMS decays scores instead of deleting, helping with crowded scenes.</p>' },
      { term: 'Anchor box', alias: ['anchor', 'anchor box', 'prior box', 'default box'], def: 'Predefined box shape at each location; the network predicts offsets from it.', purpose: 'Handle different sizes and aspect ratios.', how: 'Assign each object to the anchor with highest shape IoU.', example: 'Tall anchor for people, wide for cars.', related: 'YOLO, Faster R-CNN', deep: '<p>Anchor-free detectors (FCOS, CenterNet) predict boxes from points instead.</p>' },
      { term: 'One-stage vs two-stage detectors', alias: ['yolo', 'ssd', 'faster r-cnn', 'r-cnn', 'region proposal', 'rpn', 'one stage', 'two stage'], def: 'Two-stage: propose regions then classify (Faster R-CNN). One-stage: predict boxes densely in one pass (YOLO, SSD).', purpose: 'Accuracy vs speed trade-off.', how: 'YOLO: S × S grid, cell containing the centre is responsible.', example: '5 × 4 grid here.', related: 'NMS', deep: '<p>RetinaNet’s focal loss closed most of the accuracy gap for one-stage detectors.</p>' },
      { term: 'Average precision and mAP', alias: ['average precision', 'ap', 'map', 'mean average precision', 'precision recall curve'], def: 'AP = area under the interpolated precision–recall curve of a class; mAP = mean over classes.', purpose: 'Single score for detectors.', how: 'Rank by confidence, match at IoU ≥ t, accumulate P and R.', example: 'mAP 1.0 after NMS vs 0.92 without.', related: 'F1', deep: '<p>Interpolated precision at recall r is the maximum precision at any recall ≥ r.</p>' },
      { term: 'Precision, recall and F1', alias: ['precision', 'recall', 'sensitivity', 'f1', 'f1 score', 'accuracy', 'confusion matrix', 'imbalanced'], def: 'P = TP/(TP + FP); R = TP/(TP + FN); F1 = harmonic mean.', purpose: 'Evaluate under imbalance.', how: 'Choose by the cost of misses vs false alarms.', example: 'Cancer screen: recall matters most.', related: 'ROC', deep: '<p>Accuracy is dominated by the majority class when positives are rare.</p>' }
    ],
    G: function () {
      const D = VCS.det, n = D.nms(), raw = D.mAP(D.DET), kept = D.mAP(n.keep), m0 = D.metrics(0, 0, 20, 980), m1 = D.metrics(18, 50, 2, 930), f2 = v => v.toFixed(2);
      return {
        intro: 'Ground truth: 2 persons and 2 cars in a 640 × 400 image; 10 raw detections with confidences.',
        steps: [
          ['IoU', `<div class="calc">person boxes [85, 115, 175, 355] and [70, 130, 165, 370]:\nintersection 80 × 225 = 18 000; union 21 600 + 22 800 − 18 000 = 26 400 → IoU = ${f2(D.iou(D.DET[0].b, D.DET[1].b))}</div>`],
          ['Non-maximum suppression (IoU &gt; 0.5)', `<div class="calc">${n.steps.map(s => `keep ${s.keep.c} ${f2(s.keep.s)}${s.suppressed.length ? ' → suppress ' + s.suppressed.map(x => `${f2(x.d.s)} (IoU ${f2(x.iou)})`).join(', ') : ''}`).join('\n')}\n${D.DET.length} boxes → ${n.keep.length}</div>`],
          ['Precision–recall for “person” (after NMS)', `<div class="calc">${kept.per.person.rows.map((r, k) => `rank ${k + 1}: score ${f2(r.d.s)}, IoU ${f2(r.iou)} → ${r.tp ? 'TP' : 'FP'}, P = ${f2(r.P)}, R = ${f2(r.R)}`).join('\n')}\nAP(person) = ${f2(kept.per.person.ap)}</div>`],
          ['mAP with and without NMS', `<div class="calc">raw boxes: AP person ${f2(raw.per.person.ap)}, car ${f2(raw.per.car.ap)} → mAP ${f2(raw.map)}\nafter NMS: AP person ${f2(kept.per.person.ap)}, car ${f2(kept.per.car.ap)} → mAP ${f2(kept.map)}</div>`],
          ['Metrics for a rare disease (20 of 1 000)', `<div class="calc">always “no cancer”: accuracy ${f2(m0.acc)}, recall ${f2(m0.R)}\nmodel: TP 18, FP 50, FN 2: accuracy ${f2(m1.acc)}, precision ${f2(m1.P)}, recall ${f2(m1.R)}, F1 ${f2(m1.F1)}</div>`]
        ],
        result: `<p>NMS turns ${D.DET.length} raw boxes into ${n.keep.length} detections and lifts mAP@0.5 from ${f2(raw.map)} to ${f2(kept.map)}.</p>`,
        interpret: 'Duplicates count as false positives in evaluation, so NMS is essential; a low-confidence false alarm ranked last costs little AP.',
        tryit: ['Boxes [0, 0, 4, 4] and [2, 2, 6, 6]. IoU?', '<div class="calc">overlap 4, union 16 + 16 − 4 = 28 → <span class="hl">0.143</span></div>']
      };
    },
    H: {
      tables: [
        { title: 'Computer-vision tasks', head: ['Task', 'Output', 'Example model'], rows: [['Classification (recognition)', 'One label', 'ResNet'], ['Classification + localisation', 'Label + one box', 'CNN with box head'], ['Object detection', 'Label + box per object', 'YOLO, Faster R-CNN'], ['Semantic segmentation', 'Class per pixel', 'U-Net, DeepLab'], ['Instance segmentation', 'Mask per object', 'Mask R-CNN']] },
        { title: 'Detector families', head: ['Family', 'Stages', 'Speed', 'Notes'], rows: [['Sliding window + HOG/SVM', 'Many windows', 'Slow', 'Pre-deep-learning'], ['R-CNN / Fast R-CNN', 'Proposals + CNN', 'Slow → medium', 'Selective search proposals'], ['Faster R-CNN', 'RPN + head (two-stage)', 'Medium', 'High accuracy'], ['YOLO / SSD', 'One-stage grid + anchors', 'Real-time', 'Fast'], ['DETR', 'Transformer set prediction', 'Medium', 'No anchors or NMS']] }
      ],
      choose: { options: ['Recall', 'Precision', 'Accuracy'], questions: [['Screening for lung cancer (missing a case is very costly)', [3, 1, 0], [1, 0, 0], 'Catch every case.'], ['Spam filter that must not lose real e-mails', [0, 3, 0], [0, 1, 0], 'Avoid false alarms.'], ['Balanced classes, equal error costs', [1, 1, 3], [0, 0, 1], 'Accuracy is fine.']] }
    },
    I: {
      adv: [['Finds every object', 'Class and location.'], ['Real-time one-stage models', 'YOLO on edge devices.'], ['Shared features', 'One backbone, many boxes.'], ['Clear metrics', 'IoU, AP, mAP.']],
      dis: [['Needs box annotations', 'Expensive labels.'], ['Small and crowded objects are hard', 'NMS can remove true neighbours.'], ['Many hyper-parameters', 'Anchors, thresholds.']],
      lim: [['Boxes are coarse', 'Use segmentation for shapes.'], ['Class imbalance with background', 'Focal loss.'], ['Domain shift', 'New cameras, weather.']],
      apps: [['Autonomous driving', ''], ['Medical imaging', ''], ['Retail and logistics', ''], ['Surveillance and sports', '']]
    },
    J: {
      defs: [['IoU', `${kw('Intersection over union')} of two boxes; a detection is correct if IoU ≥ ${kw('0.5')} with a ground-truth box of the same class.`], ['Non-maximum suppression', `Keep the ${kw('highest-scoring')} box and remove same-class boxes overlapping it by more than a ${kw('threshold')}.`], ['mAP', `The ${kw('mean')} over classes of the ${kw('area under the precision–recall curve')}.`]],
      two: [['Difference between object detection and object recognition?', `<p>Recognition says ${kw('what')} is in the image; detection also says ${kw('where')}, with a box per object.</p>`], ['Why is NMS needed?', `<p>Detectors output ${kw('several overlapping boxes')} per object; duplicates would be false positives.</p>`], ['Best metric for lung-cancer screening?', `<p>${kw('Recall')} (sensitivity): missing a cancer is far worse than a false alarm.</p>`]],
      five: [['How has deep learning improved the accuracy and speed of object detection?', '<p>Accuracy: learned hierarchical features replace hand-crafted ones, end-to-end training, better box regression; speed: shared convolutional features, region proposal networks instead of selective search, one-stage detectors (YOLO/SSD) running in real time on GPUs.</p>'], ['Compute precision, recall, F1 and accuracy: TP 18, FP 50, FN 2, TN 930.', '<p>P = 0.265, R = 0.90, F1 = 0.41, accuracy = 0.948.</p>']],
      ten: [['Explain how a modern one-stage detector produces and post-processes boxes, and how its performance is evaluated, with worked IoU, NMS and AP calculations.', '<p>Backbone → grid/anchor predictions (objectness, class, offsets) → decode → threshold → NMS; IoU example; NMS trace; rank-wise P/R and all-point AP; mAP over classes; COCO IoU range.</p>']],
      numerical: [['Box A area 100, box B area 60, overlap 40. IoU?', '<div class="calc">40/(100 + 60 − 40) = <span class="hl">0.333</span></div>'], ['P = 0.8, R = 0.5. F1?', '<div class="calc">2·0.4/1.3 = <span class="hl">0.615</span></div>']],
      marks: '<ul class="mb-0"><li>Pipeline / concepts: 4.</li><li>Calculations: 4.</li><li>Metric choice: 2.</li></ul>',
      keywords: ['detection', 'recognition', 'bounding box', 'IoU', 'NMS', 'anchor', 'YOLO', 'Faster R-CNN', 'precision', 'recall', 'AP', 'mAP']
    },
    K: [
      { t: 'num', q: 'Box A [0, 0, 10, 10], box B [5, 0, 15, 10]. IoU (3 d.p.)?', a: 0.333, tol: 0.001, why: '50/(100 + 100 − 50).' },
      { t: 'mcq', q: 'NMS removes a box when…', o: ['Its score is below 0.5', 'It overlaps a higher-scored box of the same class by more than the threshold', 'It is the largest box', 'It touches the image edge'], a: 1, why: 'Duplicate suppression.', no: ['That is a score threshold.', null, 'No.', 'No.'] },
      { t: 'tf', q: 'True or false: object detection outputs a class label and a bounding box for each object.', a: true, why: 'What and where.' },
      { t: 'fill', q: 'Precision = TP / (TP + ____).', a: ['fp', 'false positives'], why: 'Definition.' },
      { t: 'num', q: '1 000 x-rays, 20 cancers; a model predicts “healthy” for all. Accuracy?', a: 0.98, tol: 0, why: '980/1000.' },
      { t: 'scn', q: 'Detecting tumours where missing one is dangerous. Which metric do you optimise?', o: ['Accuracy', 'Recall', 'Precision', 'Training loss'], a: 1, why: 'Few false negatives.', no: ['Misleading under imbalance.', null, 'Would allow misses.', 'Not a metric of use.'] },
      { t: 'order', q: 'Order NMS.', o: ['Sort boxes by confidence', 'Keep the highest-scoring box', 'Remove same-class boxes with IoU > threshold with it', 'Repeat on the remaining boxes'], why: 'Greedy algorithm.' },
      { t: 'match', q: 'Match.', o: [['Classification', 'One label per image'], ['Detection', 'Box + label per object'], ['Semantic segmentation', 'Label per pixel'], ['Instance segmentation', 'Mask per object']], why: 'Tasks.' },
      { t: 'tf', q: 'True or false: YOLO is a two-stage detector.', a: false, why: 'One-stage.' },
      { t: 'mcq', q: 'In YOLO, which grid cell is responsible for an object?', o: ['The cell with the most pixels of the object', 'The cell containing the object’s centre', 'All cells it touches', 'The top-left cell'], a: 1, why: 'Centre rule.', no: ['No.', null, 'No.', 'No.'] },
      { t: 'num', q: 'Precision 0.5, recall 1.0. F1 (3 d.p.)?', a: 0.667, tol: 0.001, why: '2·0.5/1.5.' }
    ],
    L: { scenario: 'Explain how an object detector finds objects in an image and how you would evaluate it.', model: '<p>“Unlike <b>recognition</b>, which says what is in an image, <b>detection</b> outputs a class and a <b>bounding box</b> for every object. A CNN <b>backbone</b> extracts features; in a one-stage detector like <b>YOLO</b> every <b>grid cell</b> predicts boxes relative to <b>anchor</b> shapes with confidences, while two-stage detectors propose regions first. Many overlapping boxes result, so <b>non-maximum suppression</b> keeps the highest-scoring box and removes same-class boxes whose <b>IoU</b> with it exceeds a threshold. To evaluate, I rank detections by confidence, count a <b>true positive</b> when IoU ≥ 0.5 with an unmatched ground-truth box, trace <b>precision and recall</b>, compute <b>AP</b> as the area under the curve and average it over classes for <b>mAP</b>. For rare, high-stakes positives I prioritise <b>recall</b> over accuracy.”</p>', checklist: ['Detection vs recognition', 'Backbone + head', 'Anchors / grid', 'NMS', 'IoU', 'Precision–recall, AP, mAP', 'Metric choice'] },
    M: {
      myths: [['High accuracy means a good medical model.', 'Not when positives are rare — check recall.', ''], ['NMS improves box accuracy.', 'It only removes duplicates.', ''], ['IoU 0.5 means half the box is right.', 'It is overlap divided by union, a stricter measure.', ''], ['One-stage detectors are always less accurate.', 'Modern ones match two-stage accuracy.', ''], ['A higher NMS threshold is always safer.', 'It leaves more duplicates.', '']],
      sheet: { def: 'Find and box every object, then evaluate.', flow: 'backbone → grid/anchors → boxes + scores → threshold → NMS → match (IoU) → PR → AP → mAP', points: ['IoU = ∩ / ∪; TP if ≥ 0.5.', 'NMS: keep best, drop IoU > t.', 'YOLO: centre cell responsible.', 'P = TP/(TP + FP), R = TP/(TP + FN).', 'mAP = mean AP over classes.'], keywords: ['IoU', 'NMS', 'anchor', 'AP', 'recall'], formula: 'IoU = |A ∩ B| / |A ∪ B|' }
    }
  });
})();
