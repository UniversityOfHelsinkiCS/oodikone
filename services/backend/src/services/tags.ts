import { Op } from 'sequelize'

import { Tag as TagModelType } from '@oodikone/shared/models/kone'
import { NewTag, StudentTag, Tag } from '@oodikone/shared/types'
import { TagModel, TagStudentModel } from '../models/kone'

const formatTag = (tag: TagModelType): Tag => {
  return {
    id: tag.tag_id,
    name: tag.tagname,
    studyTrack: tag.studytrack,
    personalUserId: tag.personal_user_id,
    year: tag.year,
  }
}

const formatStudentTag = (studentTag: TagStudentModel): StudentTag => {
  return {
    studentNumber: studentTag.studentnumber,
    tag: studentTag.tag ? formatTag(studentTag.tag) : null,
    tagId: studentTag.tag_id,
  }
}

export const findTagsByStudyTrack = async (studyTrack: string) => {
  const tags = await TagModel.findAll({
    where: {
      studytrack: {
        [Op.eq]: studyTrack,
      },
    },
  })
  return tags.map(tag => formatTag(tag))
}

export const findTagsFromStudyTrackById = async (studyTrack: string, tagIds: string[]) => {
  return TagModel.findAll({
    where: {
      studytrack: {
        [Op.eq]: studyTrack,
      },
      tag_id: {
        [Op.in]: tagIds,
      },
    },
  })
}

export const createNewTag = async (tag: NewTag) => {
  return TagModel.create({
    studytrack: tag.studyTrack,
    tagname: tag.name,
    personal_user_id: tag.personalUserId,
    year: Number.isNaN(tag.year) ? null : tag.year,
  })
}

export const findTagById = async (tagId: string) => {
  const tag = await TagModel.findByPk(tagId)
  return tag ? formatTag(tag) : null
}

export const deleteTag = async (tagId: string) => {
  return TagModel.destroy({
    where: {
      tag_id: {
        [Op.eq]: tagId,
      },
    },
  })
}

export const getStudentTagsByStudyTrack = async (studyTrack: string) => {
  const studentTags = await TagStudentModel.findAll({
    include: {
      model: TagModel,
      attributes: ['tag_id', 'tagname', 'personal_user_id'],
      where: {
        studytrack: {
          [Op.eq]: studyTrack,
        },
      },
    },
  })
  return studentTags.map(studentTag => formatStudentTag(studentTag))
}

export const createMultipleStudentTags = async (studentTags: StudentTag[]) => {
  return TagStudentModel.bulkCreate(
    studentTags.map(studentTag => ({
      tag_id: studentTag.tagId,
      studentnumber: studentTag.studentNumber,
    })),
    { ignoreDuplicates: true }
  )
}

export const deleteMultipleStudentTags = async (tagId: string, studentNumbers: string[]) => {
  return TagStudentModel.destroy({
    where: {
      tag_id: {
        [Op.eq]: tagId,
      },
      studentnumber: {
        [Op.in]: studentNumbers,
      },
    },
  })
}
