import type { WebGPUContext } from '@/composables/useWebGPU'

const vertexShaderCode = `
struct VertexOutput {
  @builtin(position) position: vec4<f32>,
  @location(0) texCoord: vec2<f32>,
}

@vertex
fn main(@builtin(vertex_index) vertexIndex: u32) -> VertexOutput {
  var positions = array<vec2<f32>, 6>(
    vec2<f32>(-1.0, -1.0),
    vec2<f32>( 1.0, -1.0),
    vec2<f32>(-1.0,  1.0),
    vec2<f32>(-1.0,  1.0),
    vec2<f32>( 1.0, -1.0),
    vec2<f32>( 1.0,  1.0)
  );
  
  var texCoords = array<vec2<f32>, 6>(
    vec2<f32>(0.0, 1.0),
    vec2<f32>(1.0, 1.0),
    vec2<f32>(0.0, 0.0),
    vec2<f32>(0.0, 0.0),
    vec2<f32>(1.0, 1.0),
    vec2<f32>(1.0, 0.0)
  );
  
  var output: VertexOutput;
  output.position = vec4<f32>(positions[vertexIndex], 0.0, 1.0);
  output.texCoord = texCoords[vertexIndex];
  return output;
}
`

const fragmentShaderCode = `
@group(0) @binding(0) var textureSampler: sampler;
@group(0) @binding(1) var inputTexture: texture_2d<f32>;

@fragment
fn main(@location(0) texCoord: vec2<f32>) -> @location(0) vec4<f32> {
  return textureSample(inputTexture, textureSampler, texCoord);
}
`

const comparisonFragmentCode = `
struct CompareParams {
  position: f32,
}

@group(0) @binding(0) var textureSampler: sampler;
@group(0) @binding(1) var originalTexture: texture_2d<f32>;
@group(0) @binding(2) var processedTexture: texture_2d<f32>;
@group(0) @binding(3) var<uniform> params: CompareParams;

@fragment
fn main(@location(0) texCoord: vec2<f32>) -> @location(0) vec4<f32> {
  if (texCoord.x < params.position) {
    return textureSample(originalTexture, textureSampler, texCoord);
  } else {
    return textureSample(processedTexture, textureSampler, texCoord);
  }
}
`

export class TextureRenderer {
  private ctx: WebGPUContext
  private pipeline: GPURenderPipeline
  private comparisonPipeline: GPURenderPipeline
  private sampler: GPUSampler
  private bindGroupLayout: GPUBindGroupLayout
  private comparisonBindGroupLayout: GPUBindGroupLayout
  private comparisonParamsBuffer: GPUBuffer

  constructor(ctx: WebGPUContext) {
    this.ctx = ctx

    this.sampler = ctx.device.createSampler({
      magFilter: 'linear',
      minFilter: 'linear',
    })

    // 普通渲染管线
    this.bindGroupLayout = ctx.device.createBindGroupLayout({
      entries: [
        { binding: 0, visibility: GPUShaderStage.FRAGMENT, sampler: { type: 'filtering' } },
        { binding: 1, visibility: GPUShaderStage.FRAGMENT, texture: { sampleType: 'float' } },
      ],
    })

    const vertexModule = ctx.device.createShaderModule({ code: vertexShaderCode })
    const fragmentModule = ctx.device.createShaderModule({ code: fragmentShaderCode })

    this.pipeline = ctx.device.createRenderPipeline({
      layout: ctx.device.createPipelineLayout({ bindGroupLayouts: [this.bindGroupLayout] }),
      vertex: { module: vertexModule, entryPoint: 'main' },
      fragment: { module: fragmentModule, entryPoint: 'main', targets: [{ format: ctx.format }] },
      primitive: { topology: 'triangle-list' },
    })

    // 对比渲染管线
    this.comparisonBindGroupLayout = ctx.device.createBindGroupLayout({
      entries: [
        { binding: 0, visibility: GPUShaderStage.FRAGMENT, sampler: { type: 'filtering' } },
        { binding: 1, visibility: GPUShaderStage.FRAGMENT, texture: { sampleType: 'float' } },
        { binding: 2, visibility: GPUShaderStage.FRAGMENT, texture: { sampleType: 'float' } },
        { binding: 3, visibility: GPUShaderStage.FRAGMENT, buffer: { type: 'uniform' } },
      ],
    })

    const comparisonFragmentModule = ctx.device.createShaderModule({ code: comparisonFragmentCode })

    this.comparisonPipeline = ctx.device.createRenderPipeline({
      layout: ctx.device.createPipelineLayout({ bindGroupLayouts: [this.comparisonBindGroupLayout] }),
      vertex: { module: vertexModule, entryPoint: 'main' },
      fragment: { module: comparisonFragmentModule, entryPoint: 'main', targets: [{ format: ctx.format }] },
      primitive: { topology: 'triangle-list' },
    })

    this.comparisonParamsBuffer = ctx.device.createBuffer({
      size: 16,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
    })
  }

  render(texture: GPUTexture, canvasContext: GPUCanvasContext): void {
    const bindGroup = this.ctx.device.createBindGroup({
      layout: this.bindGroupLayout,
      entries: [
        { binding: 0, resource: this.sampler },
        { binding: 1, resource: texture.createView() },
      ],
    })

    const commandEncoder = this.ctx.device.createCommandEncoder()
    const renderPass = commandEncoder.beginRenderPass({
      colorAttachments: [{
        view: canvasContext.getCurrentTexture().createView(),
        clearValue: { r: 0, g: 0, b: 0, a: 1 },
        loadOp: 'clear',
        storeOp: 'store',
      }],
    })

    renderPass.setPipeline(this.pipeline)
    renderPass.setBindGroup(0, bindGroup)
    renderPass.draw(6)
    renderPass.end()

    this.ctx.queue.submit([commandEncoder.finish()])
  }

  renderComparison(
    originalTexture: GPUTexture,
    processedTexture: GPUTexture,
    canvasContext: GPUCanvasContext,
    position: number
  ): void {
    this.ctx.queue.writeBuffer(this.comparisonParamsBuffer, 0, new Float32Array([position]))

    const bindGroup = this.ctx.device.createBindGroup({
      layout: this.comparisonBindGroupLayout,
      entries: [
        { binding: 0, resource: this.sampler },
        { binding: 1, resource: originalTexture.createView() },
        { binding: 2, resource: processedTexture.createView() },
        { binding: 3, resource: { buffer: this.comparisonParamsBuffer } },
      ],
    })

    const commandEncoder = this.ctx.device.createCommandEncoder()
    const renderPass = commandEncoder.beginRenderPass({
      colorAttachments: [{
        view: canvasContext.getCurrentTexture().createView(),
        clearValue: { r: 0, g: 0, b: 0, a: 1 },
        loadOp: 'clear',
        storeOp: 'store',
      }],
    })

    renderPass.setPipeline(this.comparisonPipeline)
    renderPass.setBindGroup(0, bindGroup)
    renderPass.draw(6)
    renderPass.end()

    this.ctx.queue.submit([commandEncoder.finish()])
  }
}

