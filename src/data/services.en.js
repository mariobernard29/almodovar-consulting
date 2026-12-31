// Versión en inglés de los servicios. Mismo orden que services.js; fotos y escenas se toman de allá.
export const SERVICES_EN = [
  {
    slugEn: 'operational-assessment', alt: 'Hands of three people reviewing documents on a table',
    title: 'Operational assessment',
    line: 'We look at how your operation runs today and where the money is going.',
    intro: 'Before proposing changes, we walk through your operation with you. We watch how materials and information actually flow, talk with the people who do the work every day and review the data you already have.',
    signs: ['You know something costs too much, but not exactly what.', 'Each department has its own version of the same problem.', 'Decisions are made without reliable data.'],
    work: [
      ['On-site review', 'We walk the warehouse, purchasing, transportation and administration to document how work really gets done.'],
      ['Process mapping', 'It is the first step to transform your operation. We identify opportunities, eliminate inefficiencies and design more profitable processes.'],
      ['Priorities', 'Findings ranked by impact and effort, so you start with what moves results the most.'],
    ],
    modes: ['Diagnostic review'],
  },
  {
    slugEn: 'warehouse-optimization', alt: 'Inside a warehouse with racks full of boxes and pallets in the aisle',
    title: 'Warehouse optimization',
    line: 'Every product in its place, and fewer trips to reach it.',
    intro: 'A full warehouse is not always a warehouse that works. We review layout, travel paths and inventory levels so that receiving, storing and picking materials takes as little time and space as possible.',
    signs: ['You are short on space, yet some products have not moved in months.', 'Filling an order depends on someone remembering where things are.', 'System inventory and physical inventory do not match.'],
    work: [
      ['Inventory analysis', 'ABC classification, detection of obsolete and excess stock, and a safety level for each item.'],
      ['Space layout', 'Locations, aisles, and receiving and shipping areas planned around how fast each product moves.'],
      ['Picking rules', 'FIFO, FEFO or LIFO depending on what you sell, with a simple way to follow them on the floor.'],
    ],
    modes: ['Inventory analysis and cost reduction', 'Warehouse and process optimization'],
  },
  {
    slugEn: 'supply-chain-planning', alt: 'Port cranes next to a cargo ship at dusk',
    title: 'Supply chain planning and control',
    line: 'Purchasing, inventory and demand working from the same plan.',
    intro: 'When purchasing, sales and the warehouse plan separately, you run out of some things and have too much of others. We connect the chain so you buy what you need, when you need it.',
    signs: ['There are rush purchases almost every week.', 'Orders go unfilled while other products pile up.', 'No one can say for sure how much will be needed next month.'],
    work: [
      ['Demand and supply plan', 'A purchasing calendar based on consumption, lead times and supply risk.'],
      ['Indicators', 'A few well-defined KPIs, each with an owner and a review schedule.'],
      ['External control', 'If you do not have a planning department, we can run your indicators and operational planning with you.'],
    ],
    modes: ['External indicators and operational planning service', 'SCM process automation follow-up'],
  },
  {
    slugEn: 'transportation-and-distribution', alt: 'Almodóvar Consultores branded truck on the highway',
    title: 'Transportation and distribution',
    line: 'On-time deliveries, with vehicles that leave well loaded.',
    intro: 'Transportation is often one of the most visible expenses and one of the least measured. We review routes, load factors and delivery times so that every trip makes sense.',
    signs: ['Vehicles leave half full.', 'Your customers call to ask where their order is.', 'Freight costs keep rising and it is not clear why.'],
    work: [
      ['Routes and frequency', 'Grouped deliveries and departure schedules based on volume and where your customers are.'],
      ['Load utilization', 'Measuring how well each vehicle is used and consolidating loads.'],
      ['Service level', 'On Time Delivery and Fill Rate as shared measures for the warehouse, transportation and sales.'],
    ],
    modes: ['Diagnostic review', 'Inventory analysis and cost reduction'],
  },
  {
    slugEn: 'standardization-and-continuous-improvement', alt: 'Pallets of boxes stored on the levels of a rack',
    title: 'Standardization and continuous improvement',
    line: 'Work that turns out just as well no matter who is on shift.',
    intro: 'We document the best known way to do each task, test it with your team and leave you a method to keep improving it. With Lean principles and no red tape.',
    signs: ['If one key person is missing, the process stops.', 'The same mistakes keep happening.', 'Procedures exist, but no one uses them.'],
    work: [
      ['Clear procedures', 'Short, visual documents written with the people who do the work.'],
      ['Waste elimination', 'Waiting, extra movement and rework that cost you money and your customer does not pay for.'],
      ['Follow-up', 'Regular reviews with indicators so the improvement lasts.'],
    ],
    modes: ['Standardization and control', 'SCM process automation follow-up'],
  },
  {
    slugEn: 'organizational-development-and-training', alt: 'Hands arranging sticky notes on a work plan',
    title: 'Organizational development and training',
    line: 'A team that understands the process and can sustain it.',
    intro: 'No change lasts if people do not make it their own. We define responsibilities and train your team with examples from your own operation.',
    signs: ['It is not clear who decides what.', 'Training means watching someone else do it.', 'Improvements last a few weeks, then things go back to how they were.'],
    work: [
      ['Roles and responsibilities', 'Who answers for each process and indicator, in writing.'],
      ['Training on the floor', 'Inventory, warehousing, indicators and continuous improvement, with real cases from your company.'],
      ['Ongoing support', 'We work with middle managers so they can keep following up on their own.'],
    ],
    modes: ['Standardization and control'],
  },
];

export const MODES_EN = [
  ['Diagnostic review', 'The starting point: a complete reading of your operation with clear priorities.'],
  ['Inventory analysis and cost reduction', 'What you have, what you have too much of and what it costs you to keep.'],
  ['External indicators and operational planning service', 'We run your KPIs and planning as if we were part of the team.'],
  ['Warehouse and process optimization', 'Redesign of layout, travel paths and workflow.'],
  ['Standardization and control', 'Procedures, owners and control points.'],
  ['SCM process automation follow-up', 'Support while you adopt tools that take manual work away.'],
];
