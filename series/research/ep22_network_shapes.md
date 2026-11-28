# ep22 Network shapes: notes

Added 2026-11-28 after the user checked the byhand.ai lists "Multi-Layer Perceptron" (encoder, decoder, autoencoder,
shrink then expand, GAN, two-tower, heads) and "Attention" (cross attention, self vs cross, shared KV).
byhand.ai is a topic map only; every number comes from the five `examples/ep22_*.py` files.

Already covered elsewhere, so not repeated: fused QKV and MQA/GQA (ep19, ep10), expand-then-shrink FFN (ep19),
the scale by the square root of the key size (ep19), softmax and the stable form (ep18).

## Examples and assumptions

- `ep22_autoencoder.py`: linear encoder 4 -> 2 and decoder 2 -> 4 (no activation), 200 points made from 2 directions
  + noise 0.05, plain gradient descent 4,000 steps. Code of 2: mean loss 0.0013 (the noise floor); code of 1: 1.18.
- `ep22_two_tower.py`: towers are one matrix each on a bag of words, unit-length outputs, temperature 0.1, in-batch
  InfoNCE. Gradients by central differences (tiny matrices). Seed 7 picked so that row 1 starts wrong (weight 0.007);
  25 steps give 0.885. Trains and tests on the same 4 pairs: it shows the loss, not generalization.
- `ep22_cross_attention.py`: whole-number toy vectors; Wq = Wk = identity, Wv a permutation. Self attention 2 x 2 with
  a causal mask; cross attention 2 x 3, no mask. "Shared KV" = one projection Wkv for both keys and values
  (16 numbers instead of 32 in the toy).
- `ep22_heads.py`: body 2 -> 8 tanh, class head (sigmoid + binary cross-entropy), value head (squared error);
  loss = sum; the gradient that reaches the features is the sum of the two head gradients (checked with central
  differences, error 2e-10). 97.8 % class accuracy on 400 new points.
- `ep22_gan.py`: generator e^s z + b (e^s keeps the spread positive), discriminator sigmoid(w1 u + w2 u^2 + c) with
  u = x / 4, non-saturating generator loss, k = 5 discriminator steps per generator step (Algorithm 1 of Goodfellow
  et al. 2014), Adam (beta1 0.5), batch 1,024, 8,000 steps. With x not scaled, batch 64 or a = 1 direct parameter, the
  spread collapsed near 0 (mode collapse) or stayed at about 0.4; these settings were chosen so the toy ends near the
  real spread. The spread still swings during training (the scene plots the whole curve, every 100 steps).

## Sources

Hinton & Salakhutdinov 2006; Huang et al. 2013 (DSSM); van den Oord et al. 2018 (InfoNCE); Radford et al. 2021 (CLIP);
Vaswani et al. 2017 (section 3.2.3); Caruana 1997; Goodfellow et al. 2014.
