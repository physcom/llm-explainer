# ep18 Matrices and softmax by hand: notes

Topic map: byhand.ai library, "Matrix Multiplication" (calculate, complexity, shape, tiled algorithm), "Activation"
(softmax, sigmoid, log-sum-exp) and "Calculating AI by Hand" (matmul, backprop). Only the topic list was used.
All numbers come from examples/ep18_matmul.py, ep18_tiling.py, ep18_softmax.py.

Not taught again (referred to): ep4 neuron weighted sum + gradient check, ep6 softmax as weights + cross-entropy,
ep3 sigmoid, ep13 FLOPs, intensity, roofline.

Modelling choices:
- FLOPs = 2 m n k (k multiplies + k adds per cell; the exact count is k - 1 adds).
- Memory reads: a counting model with slow memory and a fast memory that holds 3 tiles; naive = 2n numbers per cell,
  tiled = 2 T^2 per k-step. Intensity uses float32 (4 bytes). Not a GPU measurement.
- Overflow: float64; e^1000 = inf, inf / inf = nan.
- Gradient check: central differences, h = 1e-5; largest difference 1.3e-11.
