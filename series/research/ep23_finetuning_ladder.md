# ep23 — The fine-tuning ladder (research note)

Topic map: byhand.ai "Fine-Tuning" list (weight update, pretrain vs fine-tune, full fine-tuning, freezing layers, linear
probe, feature extraction + head, adapter layers, LoRA, full vs LoRA). Used as a list of topics only.
ep8 already teaches SFT, LoRA, QLoRA and full fine-tuning; ep23 refers to it and does not teach LoRA again.

## Experiment (examples/ep23_ladder.py)

- Body: 8 inputs → 32 → 32 (ReLU), pretrained with a linear head on task A (4 classes, 4,000 examples, Adam, 600
  mini-batch steps). Task A test accuracy 94.5 %.
- Tasks: inputs x ~ N(0, I8); 24 hidden "true" features z = ReLU(M x). Task A = argmax of a random mix of z[0:16];
  task B = argmax of another random mix of z[8:24]. Half of B's features are shared with A, half are not.
- Task B: 3 classes, 60 labelled examples; 5 draws of the 60; Adam, 300 full-batch steps, lr 0.01; test on 4,000.
- Rungs: linear probe (99 trainable), new MLP head 32→16→3 (579), unfreeze layer 2 + linear head (1,155),
  bottleneck adapter 32→4→32 between the frozen layers, up matrix at zero (391), LoRA rank 4 on layer 2, B at zero (355),
  full fine-tuning (1,443).
- A finite-difference check of the hand-written backpropagation runs first (largest relative error about 3e-9).

Results (means of 5 draws; asserted in episodes/ep23.py nums()):

| rung | trainable | task B | task A after | FLOPs / example |
|---|---|---|---|---|
| linear probe | 99 | 72.0 % | 94.5 % | 2,752 |
| new head | 579 | 71.2 % | 94.5 % | 3,680 |
| unfreeze the top | 1,155 | 78.4 % | 88.2 % | 2,752 |
| adapter | 391 | 78.9 % | 94.5 % with the adapter removed (67.4 % with it in) | 3,264 |
| LoRA | 355 | 79.0 % | 94.5 % with LoRA removed (86.4 % with it in) | 2,752 merged |
| full fine-tuning | 1,443 | 80.4 % | 84.2 % | 2,752 |

## Design choices and known limits

- The adapter first sat after layer 2 (the top layer); there it only remixed the frozen features and got 70.6 %, no better
  than the probe. Houlsby et al. put adapters inside the network; between the two layers it gets 78.9 %. The episode uses
  the inside position and does not show the first result.
- "New head" does not beat the probe here (71.2 vs 72.0 %): the frozen features miss half of task B, and 60 examples are few.
  The narration says this as "a head can mix the features, but it cannot make new ones". With other seeds or more data the
  head can win a little; this is one toy.
- Task A "with the module in" is low for the adapter (67.4 %): the adapter is trained for task B only. The practical point
  (and the narration) is that the base is unchanged, so task A uses the base without the module.
- The adapter's extra FLOPs (+19 %) are large because the toy network is tiny. At d = 4,096 with a bottleneck of 64, one
  adapter has 524,288 weights, 3.1 % of one 4,096 × 4,096 matrix (examples/ep23_adapter_hand.py). The scene says so.
- The trained up matrix in the hand pass is made up (stated in the example's docstring).

## Sources

Yosinski et al. 2014 (transferable features); Alain & Bengio 2016 (linear probes); Houlsby et al. 2019 (adapters);
Hu et al. 2021 (LoRA); Kumar et al. 2022 (fine-tuning distorts features, LP-FT); McCloskey & Cohen 1989 and
Kirkpatrick et al. 2017 (forgetting).
