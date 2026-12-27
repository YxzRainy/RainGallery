// Shared surface math, also exercised directly by the GPU regression page.
export const surfaceMathGLSL=`
  vec3 surfaceNormalize(vec3 value,vec3 fallback){
    float lengthSquared=dot(value,value);
    return lengthSquared>1.e-12&&lengthSquared<1.e20?value*inversesqrt(lengthSquared):fallback;
  }
  float surfaceRim(float facing,float exponent){
    // Even normalized vectors can have a dot product just above 1 on the GPU.
    // A negative base with a fractional exponent poisons the HDR bloom buffers.
    return pow(clamp(1.-facing,0.,1.),exponent);
  }
`;
