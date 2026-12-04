const mongoose = require('mongoose');

const { Mixed } = mongoose.Schema.Types;

const esquema = new mongoose.Schema({
    code: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true, trim: true },
    powerName: String,
    school: String,
    career: String,
    ecommerce: String,
    openingDate: String,
    currency: String,
    sfia: String,
    topic: String,
    methodology: String,
    creadoPor: mongoose.Schema.Types.ObjectId,
    activo: { type: Boolean, default: true },
    credits: String,
    classHours: String,
    extraHours: String,
    totalHours: { type: Number, default: 0 },
    modality: String,
    complexity: String,
    program: String,
    shortDescription: String,
    metaDescription: String,
    longDescription: String,
    certification: String,
    certifier: String,

    requirements: Mixed,
    desirable: Mixed,
    competencies: Mixed,
    capabilities: Mixed,
    entryProfile: Mixed,
    exitProfile: Mixed,
    keywords: Mixed,
    metadata: Mixed,

    status: {
        type: String,
        enum: ['Borrador', 'Pendiente de revisión', 'aprobado', 'devuelto'],
        default: 'Borrador'
    },

    // los llena la revision (aprobar o devolver)
    observaciones: String,
    fechaRevision: Date,
    revisadoPor: String,

    createdAt: Date,
    updatedAt: Date
}, { collection: 'cursos', versionKey: false });

module.exports = mongoose.model('Curso', esquema);
