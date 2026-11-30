import type { GpuComponentId } from '../types';

export type TrainingContent = {
  function: string;
  importance: string;
  relationships: GpuComponentId[];
};

export const TRAINING_CONTENT: Record<
  GpuComponentId,
  TrainingContent
> = {

  // LAYER 01 — PROCESSING HARDWARE

  'cuda-cores': {
    function:
      'CUDA cores are arithmetic execution units inside an NVIDIA GPU. They perform mathematical and logical operations across many parallel threads. Instead of completing an entire workload sequentially, the GPU distributes calculations across its processing resources.',
    importance:
      'Parallel execution allows GPUs to accelerate graphics rendering, scientific simulations, image processing, and general-purpose computing.',
    relationships: [
      'streaming-multiprocessor',
      'gpu-cache',
      'vram'
    ],
  },

  'streaming-multiprocessor': {
    function:
      'A Streaming Multiprocessor, or SM, organizes GPU execution resources including CUDA cores, registers, schedulers, and shared memory. CUDA threads are grouped into warps of 32 threads, which the SM schedules for execution.',
    importance:
      'SMs coordinate parallel workloads and help keep processing resources busy, allowing the GPU to perform large numbers of calculations efficiently.',
    relationships: [
      'cuda-cores',
      'tensor-cores',
      'gpu-cache'
    ],
  },

  'tensor-cores': {
    function:
      'Tensor Cores are specialized processing units that accelerate matrix multiplication and accumulation operations. They support different numerical precision formats depending on the GPU architecture.',
    importance:
      'Matrix calculations are fundamental to neural networks. Tensor Cores accelerate artificial intelligence, machine learning, and technologies such as AI-assisted image upscaling.',
    relationships: [
      'streaming-multiprocessor',
      'cuda-cores',
      'vram'
    ],
  },

  'rt-cores': {
    function:
      'Ray Tracing Cores accelerate calculations involving rays and their intersections with objects in a virtual scene. They help determine how light interacts with surfaces and geometry.',
    importance:
      'Dedicated ray tracing hardware reduces the computational burden of producing realistic reflections, shadows, and lighting in modern graphics.',
    relationships: [
      'streaming-multiprocessor',
      'cuda-cores',
      'texture-mapping-units'
    ],
  },

  'texture-mapping-units': {
    function:
      'Texture Mapping Units retrieve and filter texture information used to give 3D objects detailed surfaces. They sample stored image data to determine how textures should appear on rendered geometry.',
    importance:
      'TMUs help produce smooth and detailed surfaces without requiring general-purpose processing units to perform every texture sampling operation.',
    relationships: [
      'gpu-cache',
      'vram',
      'render-output-units'
    ],
  },

  'render-output-units': {
    function:
      'Render Output Units perform operations near the end of the traditional graphics rendering pipeline. These operations include color blending, depth testing, and writing pixel results to memory.',
    importance:
      'ROPs help determine which pixels appear in the completed frame and how overlapping or transparent surfaces are combined.',
    relationships: [
      'texture-mapping-units',
      'memory-controller',
      'vram'
    ],
  },

  'gpu-cache': {
    function:
      'GPU cache is fast, limited-capacity memory located within the GPU chip. L1 cache serves nearby processing resources, while L2 cache is generally shared across larger portions of the GPU.',
    importance:
      'Keeping frequently requested information close to processing units reduces slower VRAM accesses and helps prevent execution resources from waiting unnecessarily for data.',
    relationships: [
      'cuda-cores',
      'streaming-multiprocessor',
      'memory-controller',
      'vram'
    ],
  },

  'memory-controller': {
    function:
      'The memory controller manages communication between the GPU processor and its dedicated video memory. It coordinates memory requests and organizes the transfer of data through memory channels.',
    importance:
      'Efficient memory transfers help supply processing units with the information they need. Memory performance is especially important for high-resolution graphics and data-intensive workloads.',
    relationships: [
      'gpu-cache',
      'vram',
      'gpu-chip'
    ],
  },


  // LAYER 02 — GRAPHICS CARD HARDWARE

  'gpu-chip': {
    function:
      'The GPU chip is the primary processor mounted on the graphics card. It contains billions of transistors organized into execution units, memory systems, scheduling resources, and specialized graphics hardware.',
    importance:
      'The GPU chip performs the actual computations behind graphics rendering, parallel processing, artificial intelligence, and other accelerated workloads.',
    relationships: [
      'pcb',
      'streaming-multiprocessor',
      'vram',
      'thermal-paste'
    ],
  },

  'pcb': {
    function:
      'The Printed Circuit Board is the physical foundation of the graphics card. Multiple layers of conductive copper pathways connect the GPU chip, memory modules, voltage regulators, and external connectors.',
    importance:
      'The PCB allows electrical power and high-speed data signals to travel between components while physically supporting the hardware.',
    relationships: [
      'gpu-chip',
      'vram',
      'voltage-regulator-module',
      'pcie-connector'
    ],
  },

  'displayport': {
    function:
      'DisplayPort is a digital interface that transfers video and audio from the graphics card to a compatible display. Depending on the supported version, it can accommodate high resolutions and refresh rates.',
    importance:
      'DisplayPort allows users to experience the visual results generated by the GPU, particularly on high-performance computer monitors.',
    relationships: [
      'gpu-chip',
      'render-output-units',
      'vram'
    ],
  },

  'hdmi-port': {
    function:
      'HDMI stands for High-Definition Multimedia Interface. It transfers digital video and audio from the graphics card to devices such as televisions, monitors, and projectors.',
    importance:
      'HDMI provides a widely supported connection for displaying the completed images generated by the graphics card.',
    relationships: [
      'gpu-chip',
      'render-output-units',
      'displayport'
    ],
  },

  'power-connector': {
    function:
      'The power connector delivers additional electrical energy from the computer power supply to the graphics card. This supplements the power available through the PCIe slot when required.',
    importance:
      'High-performance graphics cards require substantial electrical power to operate their processing units, memory, and cooling hardware.',
    relationships: [
      'voltage-regulator-module',
      'pcb',
      'gpu-chip'
    ],
  },

  'pcie-connector': {
    function:
      'The Peripheral Component Interconnect Express connector attaches the graphics card to the motherboard. Its conductive contacts provide a high-speed communication interface between the GPU and the host computer.',
    importance:
      'PCIe allows the CPU to submit work, transfer information, and retrieve computation results. The motherboard slot can also supply electrical power.',
    relationships: [
      'pcb',
      'gpu-chip',
      'power-connector'
    ],
  },

  'voltage-regulator-module': {
    function:
      'The Voltage Regulator Module, or VRM, converts incoming electrical power into lower and carefully regulated voltages. It uses switching circuitry, inductors, and capacitors to maintain stable power delivery.',
    importance:
      'Sensitive GPU and memory circuitry requires stable voltage. The VRM supports reliable operation as power demand changes during intensive workloads.',
    relationships: [
      'power-connector',
      'gpu-chip',
      'vram',
      'thermal-pads'
    ],
  },

  'vram': {
    function:
      'Video Random Access Memory is dedicated memory used by the GPU. It stores active information such as textures, frame buffers, geometry, datasets, and machine-learning model parameters.',
    importance:
      'VRAM provides high-bandwidth access to workload data. Insufficient memory capacity or bandwidth can limit performance and the size of workloads the GPU can handle efficiently.',
    relationships: [
      'memory-controller',
      'gpu-cache',
      'gpu-chip',
      'thermal-pads'
    ],
  },


  // LAYER 03 — COOLING ASSEMBLY

  'thermal-paste': {
    function:
      'Thermal paste is a heat-conducting material applied between the GPU chip and the cooling surface. It fills microscopic imperfections that would otherwise trap insulating air.',
    importance:
      'Improving contact between the chip and cooler allows thermal energy to leave the processor more efficiently, helping maintain safe operating temperatures.',
    relationships: [
      'gpu-chip',
      'copper-heat-pipes',
      'heatsink'
    ],
  },

  'copper-heat-pipes': {
    function:
      'Heat pipes contain a working fluid that evaporates near a hot surface and condenses in a cooler region. This cycle transports thermal energy away from the GPU toward the heatsink.',
    importance:
      'Heat pipes distribute heat across a larger cooling area, reducing concentrated hot spots around the processor.',
    relationships: [
      'thermal-paste',
      'heatsink',
      'gpu-chip'
    ],
  },

  'heatsink': {
    function:
      'A heatsink is a conductive metal structure containing numerous thin fins. These fins increase the surface area available for transferring thermal energy into the surrounding air.',
    importance:
      'The heatsink allows heat produced by the GPU to dissipate more effectively, helping prevent overheating and temperature-related performance reductions.',
    relationships: [
      'copper-heat-pipes',
      'cooling-fans',
      'thermal-paste'
    ],
  },

  'cooling-fans': {
    function:
      'Cooling fans generate airflow across the heatsink and surrounding hardware. Their speed may increase or decrease automatically in response to component temperatures.',
    importance:
      'Continuous airflow removes warmed air from the cooling assembly and replaces it with cooler air, improving heat dissipation during demanding workloads.',
    relationships: [
      'heatsink',
      'copper-heat-pipes',
      'gpu-chip'
    ],
  },

  'thermal-pads': {
    function:
      'Thermal pads are flexible heat-conducting materials placed between components and cooling surfaces. They accommodate larger gaps and differences in component height.',
    importance:
      'Memory chips and voltage regulators also generate heat. Thermal pads allow these components to transfer thermal energy into the cooling assembly.',
    relationships: [
      'vram',
      'voltage-regulator-module',
      'heatsink'
    ],
  },

};