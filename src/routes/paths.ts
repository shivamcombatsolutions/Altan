// const root = {
//   auth: "/auth",
//   dashboard: "/dashboard",
// };

// const managementRoot = `${root.dashboard}/management`;
// const IDFRegionRoot = `${root.dashboard}/idf-data`;
// const projectsRoot = `${managementRoot}/projects`;
// const projectCreateRoot = `${projectsRoot}/create`;
// const customersRoot = `${managementRoot}/customers`;
// const customerCreateRoot = `${customersRoot}/create`;

// export const paths = {
//   auth: {
//     customer: {
//       login: `${root.auth}/customer/login`,
//       register: `${root.auth}/customer/register`,
//       loginWithGoogleVerification: `${root.auth}/auth/google/verify`,
//     },
//     staff: {
//       login: `${root.auth}/staff/login`,
//       verify: `${root.auth}/staff/verify`,
//     },
//     forgotPassword: `${root.auth}/forgot-password`,
//     resetPassword: `${root.auth}/reset-password`,
//   },
//   dashboard: {
//     root: `${root.dashboard}`,
//     idfRegion: {
//       root: IDFRegionRoot,
//       list: IDFRegionRoot,
//     },
//     management: {
//       root: managementRoot,
//       projects: {
//         root: projectsRoot,
//         list: `${projectsRoot}/list`,
//         create: projectCreateRoot,
//         calculatorSelection: projectCreateRoot,
//         projectSetup: `${projectCreateRoot}/setup`,
//         workflowRoot: (projectId: string) =>
//           `${projectCreateRoot}/${projectId}`,
//         edit: (id: string) => `${projectsRoot}/${id}/edit`,
//       },
//       customers: {
//         root: customersRoot,
//         list: `${customersRoot}/list`,
//         create: customerCreateRoot,
//       },
//       idfRegion: {
//         root: IDFRegionRoot,
//         list: IDFRegionRoot,
//       },
//       ifdData: IDFRegionRoot,
//     },
//   },
//   projectCreation: {
//     calculatorSelection: projectCreateRoot,
//     projectSetup: `${projectCreateRoot}/setup`,
//   },
//   engineering: {
//     root: `${projectCreateRoot}/:projectId`,
//     workflowRoot: (projectId: string) => `${projectCreateRoot}/${projectId}`,
//     stormEvent: (projectId: string) =>
//       `${projectCreateRoot}/${projectId}/storm-event`,
//     additionalStorage: (projectId: string) =>
//       `${projectCreateRoot}/${projectId}/additional-storage`,
//     productConfig: (projectId: string) =>
//       `${projectCreateRoot}/${projectId}/product`,
//     tankInputs: (projectId: string) =>
//       `${projectCreateRoot}/${projectId}/tank-inputs`,
//     tankDesign: (projectId: string) =>
//       `${projectCreateRoot}/${projectId}/tank-design`,
//     design3D: (projectId: string) =>
//       `${projectCreateRoot}/${projectId}/3d-design`,
//     validation: (projectId: string) =>
//       `${projectCreateRoot}/${projectId}/validation`,
//     reports: (projectId: string) => `${projectCreateRoot}/${projectId}/reports`,
//     proposalBuilder: (projectId: string) =>
//       `${projectCreateRoot}/${projectId}/reports/proposal-builder`,
//     proposalPreview: (projectId: string) =>
//       `${projectCreateRoot}/${projectId}/reports/proposal-preview`,
//     orderAcceptance: (projectId: string) =>
//       `${projectCreateRoot}/${projectId}/reports/order-acceptance`,
//   },
// };





const root = {
  auth: "/auth",
  dashboard: "/dashboard",
};

const managementRoot = `${root.dashboard}/management`;
const IDFRegionRoot = `${root.dashboard}/idf-data`;
const productMasterRoot = `${managementRoot}/product-master`;
const projectsRoot = `${managementRoot}/projects`;
const projectCreateRoot = `${projectsRoot}/create`;
const customersRoot = `${managementRoot}/customers`;
const customerCreateRoot = `${customersRoot}/create`;
const userMgmtRoot = `${managementRoot}/user-management`;
const systemSettingsRoot = `${managementRoot}/system-settings`;

export const paths = {
  auth: {
    customer: {
      login: `${root.auth}/customer/login`,
      register: `${root.auth}/customer/register`,
      forgotPassword: `${root.auth}/forgot-password`,
      loginWithGoogleVerification: `${root.auth}/auth/google/verify`,
    },
    staff: {
      login: `${root.auth}/staff/login`,
      verify: `${root.auth}/staff/verify`,
    },
    forgotPassword: `${root.auth}/forgot-password`,
    resetPassword: `${root.auth}/reset-password`,
  },
  dashboard: {
    root: `${root.dashboard}`,
    idfRegion: {
      root: IDFRegionRoot,
      list: IDFRegionRoot,
    },
    management: {
      root: managementRoot,
      projects: {
        root: projectsRoot,
        list: `${projectsRoot}/list`,
        create: projectCreateRoot,
        calculatorSelection: projectCreateRoot,
        projectSetup: `${projectCreateRoot}/setup`,
        workflowRoot: (projectId: string) =>
          `${projectCreateRoot}/${projectId}`,
        edit: (id: string) => `${projectsRoot}/${id}/edit`,
      },
      customers: {
        root: customersRoot,
        list: `${customersRoot}/list`,
        create: customerCreateRoot,
      },
      idfRegion: {
        root: IDFRegionRoot,
        list: IDFRegionRoot,
      },
      ifdData: IDFRegionRoot,
      productMaster: {
        root: productMasterRoot,
        list: productMasterRoot,
        create: `${productMasterRoot}/new`,
        edit: (id: string) => `${productMasterRoot}/${id}/edit`,
      },
      userManagement: {
        root: userMgmtRoot,
        list: userMgmtRoot,
        create: `${userMgmtRoot}/new`,
        edit: (id: string) => `${userMgmtRoot}/${id}/edit`,
      },
      systemSettings: systemSettingsRoot,
    },
  },
  projectCreation: {
    calculatorSelection: projectCreateRoot,
    projectSetup: `${projectCreateRoot}/setup`,
  },
  engineering: {
    root: `${projectCreateRoot}/:projectId`,
    workflowRoot: (projectId: string) => `${projectCreateRoot}/${projectId}`,
    stormEvent: (projectId: string) =>
      `${projectCreateRoot}/${projectId}/storm-event`,
    additionalStorage: (projectId: string) =>
      `${projectCreateRoot}/${projectId}/additional-storage`,
    productConfig: (projectId: string) =>
      `${projectCreateRoot}/${projectId}/product`,
    tankInputs: (projectId: string) =>
      `${projectCreateRoot}/${projectId}/tank-inputs`,
    tankDesign: (projectId: string) =>
      `${projectCreateRoot}/${projectId}/tank-design`,
    design3D: (projectId: string) =>
      `${projectCreateRoot}/${projectId}/3d-design`,
    validation: (projectId: string) =>
      `${projectCreateRoot}/${projectId}/validation`,
    reports: (projectId: string) => `${projectCreateRoot}/${projectId}/reports`,
    proposalBuilder: (projectId: string) =>
      `${projectCreateRoot}/${projectId}/reports/proposal-builder`,
    proposalPreview: (projectId: string) =>
      `${projectCreateRoot}/${projectId}/reports/proposal-preview`,
    orderAcceptance: (projectId: string) =>
      `${projectCreateRoot}/${projectId}/reports/order-acceptance`,
  },
};